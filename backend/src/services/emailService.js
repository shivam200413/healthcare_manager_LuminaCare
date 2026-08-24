const nodemailer = require('nodemailer');

let transporter;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_PORT === '465',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
};

const sendEmail = async ({ to, subject, html, text }) => {
  const transport = getTransporter();
  const info = await transport.sendMail({
    from: process.env.EMAIL_FROM || 'Healthcare Manager <noreply@healthcare.com>',
    to, subject, html,
    text: text || html.replace(/<[^>]+>/g, ''),
  });
  console.log(`[Email] Sent to ${to}: ${info.messageId}`);
  return info;
};

const sendAppointmentConfirmation = async ({ patientEmail, patientName, doctorName, appointmentDate, startTime, endTime, specialisation }) => {
  return sendEmail({
    to: patientEmail,
    subject: `Appointment Confirmed — ${appointmentDate} at ${startTime}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
        <h2 style="color:#2563eb;">Appointment Confirmed ✓</h2>
        <p>Dear <strong>${patientName}</strong>,</p>
        <p>Your appointment has been successfully booked.</p>
        <table style="border-collapse:collapse;width:100%;">
          <tr><td style="padding:8px;border:1px solid #e5e7eb;"><strong>Doctor</strong></td><td style="padding:8px;border:1px solid #e5e7eb;">Dr. ${doctorName}</td></tr>
          <tr><td style="padding:8px;border:1px solid #e5e7eb;"><strong>Specialisation</strong></td><td style="padding:8px;border:1px solid #e5e7eb;">${specialisation}</td></tr>
          <tr><td style="padding:8px;border:1px solid #e5e7eb;"><strong>Date</strong></td><td style="padding:8px;border:1px solid #e5e7eb;">${appointmentDate}</td></tr>
          <tr><td style="padding:8px;border:1px solid #e5e7eb;"><strong>Time</strong></td><td style="padding:8px;border:1px solid #e5e7eb;">${startTime} – ${endTime}</td></tr>
        </table>
        <p style="margin-top:20px;color:#6b7280;">Please arrive 10 minutes early.</p>
      </div>`,
  });
};

const sendCancellationEmail = async ({ patientEmail, patientName, doctorName, appointmentDate, startTime, reason }) => {
  return sendEmail({
    to: patientEmail,
    subject: `Appointment Cancelled — ${appointmentDate}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
        <h2 style="color:#dc2626;">Appointment Cancelled</h2>
        <p>Dear <strong>${patientName}</strong>,</p>
        <p>Your appointment on <strong>${appointmentDate}</strong> at <strong>${startTime}</strong> with Dr. <strong>${doctorName}</strong> has been cancelled${reason ? ` (${reason})` : ' due to doctor leave'}.</p>
        <p>Please rebook at your earliest convenience. We apologise for the inconvenience.</p>
      </div>`,
  });
};

const sendMedicationReminder = async ({ patientEmail, patientName, medicationName, dosage, time }) => {
  return sendEmail({
    to: patientEmail,
    subject: `Medication Reminder — ${medicationName}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
        <h2 style="color:#059669;">Medication Reminder 💊</h2>
        <p>Dear <strong>${patientName}</strong>, this is a reminder to take <strong>${medicationName}</strong> (${dosage}) at ${time}.</p>
      </div>`,
  });
};

module.exports = { sendEmail, sendAppointmentConfirmation, sendCancellationEmail, sendMedicationReminder };
