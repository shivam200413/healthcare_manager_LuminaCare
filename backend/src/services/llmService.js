const { GoogleGenerativeAI } = require('@google/generative-ai');
const Groq = require('groq-sdk');

const LLM_TIMEOUT_MS = 10000;
const MAX_RETRIES = 2;

let geminiClient;
let groqClient;

const getProvider = () => {
  const provider = process.env.LLM_PROVIDER || 'gemini';
  if (provider === 'groq') {
    if (!groqClient) groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
    return { type: 'groq', client: groqClient };
  }
  if (!geminiClient) geminiClient = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  return { type: 'gemini', client: geminiClient };
};

const callLLMWithTimeout = async (prompt, attempt = 1) => {
  const { type, client } = getProvider();
  
  const timeoutPromise = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('LLM request timed out')), LLM_TIMEOUT_MS)
  );

  let llmPromise;
  
  if (type === 'groq') {
    llmPromise = client.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.3-70b-versatile',
      response_format: { type: 'json_object' }
    }).then(res => res.choices[0]?.message?.content);
  } else {
    // Gemini
    const model = client.getGenerativeModel({ 
      model: 'gemini-1.5-flash',
      generationConfig: { responseMimeType: "application/json" } 
    });
    llmPromise = model.generateContent(prompt).then(res => res.response.text());
  }

  try {
    const responseText = await Promise.race([llmPromise, timeoutPromise]);
    // Extract JSON if it's wrapped in markdown blocks
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No valid JSON object found in response');
    return JSON.parse(jsonMatch[0]);
  } catch (err) {
    if (attempt < MAX_RETRIES) {
      console.warn(`[LLM] Attempt ${attempt} failed: ${err.message}. Retrying...`);
      await new Promise(r => setTimeout(r, 1000 * attempt)); // Linear backoff
      return callLLMWithTimeout(prompt, attempt + 1);
    }
    throw err;
  }
};

const generatePreVisitSummary = async (symptoms, patientHistory = '') => {
  const prompt = `Analyse these symptoms and return a valid JSON object.
Symptoms: ${symptoms}
${patientHistory ? `Patient History Notes: ${patientHistory}` : ''}

Required JSON format:
{
  "urgencyLevel": "Low" | "Medium" | "High",
  "chiefComplaint": "<one sentence summary of the main complaint>",
  "suggestedQuestions": ["<question 1>", "<question 2>", "<question 3>"],
  "preVisitSummary": "<2-3 sentence patient-context summary for the doctor>"
}`;

  try {
    const parsed = await callLLMWithTimeout(prompt);
    return {
      urgencyLevel: ['Low', 'Medium', 'High'].includes(parsed.urgencyLevel) ? parsed.urgencyLevel : 'Medium',
      chiefComplaint: parsed.chiefComplaint || symptoms.substring(0, 200),
      suggestedQuestions: Array.isArray(parsed.suggestedQuestions) ? parsed.suggestedQuestions.slice(0, 3) : [],
      preVisitSummary: parsed.preVisitSummary || symptoms,
    };
  } catch (err) {
    console.error('[LLM] Pre-visit summary failed, using graceful fallback:', err.message);
    return {
      urgencyLevel: 'Medium',
      chiefComplaint: symptoms.substring(0, 200),
      suggestedQuestions: [],
      preVisitSummary: `Patient reported: ${symptoms}`,
    };
  }
};

const generatePostVisitSummary = async (clinicalNotes, prescriptions) => {
  const prescriptionText = Array.isArray(prescriptions)
    ? prescriptions.map(p => `${p.name} ${p.dosage} ${p.frequency}`).join(', ')
    : String(prescriptions);

  const prompt = `Convert these clinical notes into a patient-friendly summary with medication schedule and follow-up steps. Return a valid JSON object.

Clinical Notes: ${clinicalNotes}
Prescriptions: ${prescriptionText}

Required JSON format:
{
  "postVisitSummary": "<Patient-friendly 2-3 sentence explanation of what was discussed and diagnosed>",
  "followUpChecklist": ["<action item 1>", "<action item 2>", "<action item 3>"]
}`;

  try {
    const parsed = await callLLMWithTimeout(prompt);
    return {
      postVisitSummary: parsed.postVisitSummary || clinicalNotes,
      followUpChecklist: Array.isArray(parsed.followUpChecklist) ? parsed.followUpChecklist : [],
    };
  } catch (err) {
    console.error('[LLM] Post-visit summary failed, using graceful fallback:', err.message);
    return {
      postVisitSummary: clinicalNotes,
      followUpChecklist: [],
    };
  }
};

module.exports = { generatePreVisitSummary, generatePostVisitSummary };
