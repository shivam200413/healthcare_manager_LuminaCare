require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const bcrypt = require('bcryptjs');
const { pool, initializeDatabase, query } = require('../config/db');
const { generateSlotsForDoctor } = require('../services/slotService');

const seed = async () => {
  console.log('🌱 Starting database seeding...');
  await initializeDatabase();

  await query('TRUNCATE notification_jobs, medication_reminders, appointments, appointment_slots, doctor_leaves, doctor_profiles, users RESTART IDENTITY CASCADE');
  console.log('✓ Cleared existing data');

  const adminHash = await bcrypt.hash('Admin@123', 12);
  const adminRes = await query(
    `INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,$4) RETURNING *`,
    ['Clinic Admin', 'admin@apollo-care.in', adminHash, 'admin']
  );
  console.log(`✓ Admin created: ${adminRes.rows[0].email}`);

  const doctorData = [
    { name: 'Dr. Ramesh Narayan', email: 'dr.narayan@apollo-care.in', specialisation: 'Cardiology', qualification: 'MBBS, MD (Cardiology), DM', experienceYears: 18, startTime: '09:00', endTime: '16:00', slotDuration: 30, consultationFee: 1500, bio: 'Senior Cardiologist with 18+ years of experience specializing in preventive cardiology and heart failure management at AIIMS.' },
    { name: 'Dr. Sunita Reddy', email: 'dr.reddy@apollo-care.in', specialisation: 'Dermatology', qualification: 'MBBS, MD (Dermatology)', experienceYears: 12, startTime: '10:00', endTime: '18:00', slotDuration: 20, consultationFee: 800, bio: 'Expert in clinical and aesthetic dermatology, focusing on acne treatment, pigmentation, and laser therapies.' },
    { name: 'Dr. Amit Patel', email: 'dr.patel@apollo-care.in', specialisation: 'General Medicine', qualification: 'MBBS, MD (Internal Medicine)', experienceYears: 8, startTime: '08:00', endTime: '14:00', slotDuration: 15, consultationFee: 600, bio: 'Dedicated primary care physician focused on holistic patient wellness, diabetes management, and hypertension.' },
    { name: 'Dr. Meera Iyer', email: 'dr.iyer@apollo-care.in', specialisation: 'Pediatrics', qualification: 'MBBS, MD (Pediatrics)', experienceYears: 15, startTime: '11:00', endTime: '19:00', slotDuration: 20, consultationFee: 1000, bio: 'Compassionate pediatrician specializing in newborn care, vaccinations, and childhood infectious diseases.' },
  ];

  const doctorHash = await bcrypt.hash('Doctor@123', 12);
  const doctorIds = [];
  for (const d of doctorData) {
    const res = await query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,$4) RETURNING *`,
      [d.name, d.email, doctorHash, 'doctor']
    );
    const user = res.rows[0];
    await query(
      `INSERT INTO doctor_profiles (user_id, specialisation, qualification, experience_years, working_days, start_time, end_time, slot_duration_minutes, consultation_fee, bio)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [user.id, d.specialisation, d.qualification, d.experienceYears, [1,2,3,4,5,6], d.startTime, d.endTime, d.slotDuration, d.consultationFee, d.bio]
    );
    doctorIds.push(user.id);
    console.log(`✓ Doctor created: ${d.email} (${d.specialisation})`);
  }

  const patientHash = await bcrypt.hash('Patient@123', 12);
  const patientData = [
    { name: 'Rahul Sharma', email: 'rahul.s@example.in', phone: '+91-9876543210' },
    { name: 'Priya Desai', email: 'priya.d@example.in', phone: '+91-9876543211' },
    { name: 'Vikram Singh', email: 'vikram.s@example.in', phone: '+91-9876543212' },
  ];
  const patientIds = [];
  for (const p of patientData) {
    const res = await query(
      `INSERT INTO users (name, email, password_hash, role, phone) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [p.name, p.email, patientHash, 'patient', p.phone]
    );
    patientIds.push(res.rows[0].id);
    console.log(`✓ Patient created: ${p.email}`);
  }

  for (const docId of doctorIds) {
    const count = await generateSlotsForDoctor(docId, 7);
    console.log(`✓ Generated ${count} slots for doctor ${docId}`);
  }

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const slotRes = await query(
    `SELECT * FROM appointment_slots WHERE doctor_id = $1 AND slot_date = $2 AND status = 'available' ORDER BY start_time LIMIT 2`,
    [doctorIds[0], tomorrowStr]
  );

  for (let i = 0; i < Math.min(slotRes.rows.length, 2); i++) {
    const slot = slotRes.rows[i];
    await query(`UPDATE appointment_slots SET status = 'booked' WHERE id = $1`, [slot.id]);
    await query(
      `INSERT INTO appointments
         (slot_id, patient_id, doctor_id, appointment_date, start_time, end_time, symptoms, urgency_level, chief_complaint, suggested_questions, pre_visit_summary)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        slot.id, patientIds[i], doctorIds[0], slot.slot_date, slot.start_time, slot.end_time,
        i === 0 ? 'Experiencing chest pain and shortness of breath for the last 3 days after walking.' : 'Noticed irregular heartbeat and sweating during morning yoga.',
        i === 0 ? 'High' : 'Medium',
        i === 0 ? 'Acute chest pain with exertional dyspnoea' : 'Exercise-induced palpitations',
        JSON.stringify(i === 0 ? ['When exactly did the chest pain start?', 'Does it radiate to your left arm or jaw?', 'Any history of hypertension?'] : ['How often do you experience palpitations?', 'Any dizziness or fainting spells?', 'Family history of heart disease?']),
        i === 0 ? 'Patient presents with a 3-day history of chest pain and dyspnoea upon exertion. High urgency — possible cardiac event should be ruled out immediately.' : 'Patient reports palpitations during physical activity. Medium urgency — arrhythmia evaluation warranted.'
      ]
    );
    console.log(`✓ Sample appointment created for patient ${patientData[i].name}`);
  }

  console.log('\n🎉 Indian localization seeding complete!');
  await pool.end();
};

seed().catch(err => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
