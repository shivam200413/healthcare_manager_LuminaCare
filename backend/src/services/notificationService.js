const NotificationJob = require('../models/NotificationJob');
const { sendAppointmentConfirmation, sendCancellationEmail, sendMedicationReminder } = require('./emailService');
const { createCalendarEvent } = require('./googleCalendarService');
const { query } = require('../config/db');

const processNotificationJob = async (job) => {
  const { id, type, payload, attempts } = job;
  try {
    switch (type) {
      case 'confirmation_email':
        await sendAppointmentConfirmation(payload);
        break;
      case 'cancellation_email':
        await sendCancellationEmail(payload);
        break;
      case 'medication_reminder':
        await sendMedicationReminder(payload);
        break;
      case 'google_calendar_sync':
        await createCalendarEvent(payload.userId, payload.eventData);
        break;
      default:
        throw new Error(`Unknown notification type: ${type}`);
    }
    await NotificationJob.markCompleted(id);
    console.log(`[Notification] Job ${id} (${type}) completed`);
  } catch (err) {
    console.error(`[Notification] Job ${id} (${type}) failed:`, err.message);
    await NotificationJob.markFailed(id, err.message, attempts);
  }
};

const parseFrequency = (frequency) => {
  const f = frequency.toLowerCase();
  if (f.includes('once') || f.includes('od')) return 1;
  if (f.includes('twice') || f.includes('bd')) return 2;
  if (f.includes('three') || f.includes('tds')) return 3;
  if (f.includes('four') || f.includes('qid')) return 4;
  const num = parseInt(f);
  return isNaN(num) ? 1 : num;
};

const scheduleMedicationReminders = async (appointmentId, patientId, patientEmail, patientName, prescriptions) => {
  if (!Array.isArray(prescriptions)) return;
  for (const rx of prescriptions) {
    const { name: medicationName, dosage, frequency, durationDays } = rx;
    if (!medicationName || !frequency) continue;

    const timesPerDay = parseFrequency(frequency);
    const days = parseInt(durationDays) || 7;
    const now = new Date();

    for (let d = 0; d < days; d++) {
      for (let t = 0; t < timesPerDay; t++) {
        const reminderTime = new Date(now);
        reminderTime.setDate(now.getDate() + d);
        reminderTime.setHours(8 + t * Math.floor(12 / timesPerDay), 0, 0, 0);

        await query(
          `INSERT INTO medication_reminders
             (appointment_id, patient_id, medication_name, dosage, frequency, reminder_time)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [appointmentId, patientId, medicationName, dosage, frequency, reminderTime]
        );

        await NotificationJob.create({
          type: 'medication_reminder',
          payload: { patientEmail, patientName, medicationName, dosage, time: reminderTime.toISOString() },
          nextRetryAt: reminderTime,
        });
      }
    }
  }
};

module.exports = { processNotificationJob, scheduleMedicationReminders };
