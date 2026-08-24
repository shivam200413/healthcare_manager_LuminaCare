const { query } = require('../config/db');
const NotificationJob = require('../models/NotificationJob');

const processMedicationReminders = async () => {
  const result = await query(
    `SELECT mr.*, u.email AS patient_email, u.name AS patient_name
     FROM medication_reminders mr
     JOIN users u ON u.id = mr.patient_id
     WHERE mr.status = 'pending' AND mr.reminder_time <= NOW()`,
    []
  );

  for (const reminder of result.rows) {
    await query('UPDATE medication_reminders SET status = $1 WHERE id = $2', ['processed', reminder.id]);
    await NotificationJob.create({
      type: 'medication_reminder',
      payload: {
        patientEmail: reminder.patient_email,
        patientName: reminder.patient_name,
        medicationName: reminder.medication_name,
        dosage: reminder.dosage,
        time: reminder.reminder_time,
      },
    });
  }
  return result.rows.length;
};

module.exports = { processMedicationReminders };
