const { query } = require('../config/db');
const Appointment = require('../models/Appointment');
const AppointmentSlot = require('../models/AppointmentSlot');
const NotificationJob = require('../models/NotificationJob');

const previewLeave = async (doctorId, leaveDate) => {
  const affected = await Appointment.findAffectedByLeave(doctorId, leaveDate);
  return {
    leaveDate,
    affectedCount: affected.length,
    appointments: affected.map(a => ({
      id: a.id,
      patientName: a.patient_name,
      startTime: a.start_time,
      endTime: a.end_time,
    })),
  };
};

const applyLeave = async (doctorId, leaveDate, reason, createdBy) => {
  const existing = await query(
    'SELECT id FROM doctor_leaves WHERE doctor_id = $1 AND leave_date = $2',
    [doctorId, leaveDate]
  );
  if (existing.rows.length > 0) throw new Error('Leave already exists for this date');

  await query(
    'INSERT INTO doctor_leaves (doctor_id, leave_date, reason, created_by) VALUES ($1,$2,$3,$4)',
    [doctorId, leaveDate, reason || null, createdBy]
  );

  const doctorResult = await query('SELECT name FROM users WHERE id = $1', [doctorId]);
  const doctorName = doctorResult.rows[0]?.name || 'Doctor';

  await AppointmentSlot.markUnavailable(doctorId, leaveDate);

  const affected = await Appointment.findAffectedByLeave(doctorId, leaveDate);
  const cancelledIds = [];
  for (const appt of affected) {
    await Appointment.cancelByLeave(appt.id);
    await NotificationJob.create({
      type: 'cancellation_email',
      payload: {
        patientEmail: appt.patient_email,
        patientName: appt.patient_name,
        doctorName,
        appointmentDate: leaveDate,
        startTime: appt.start_time,
        reason: reason || 'Doctor on leave',
      },
    });
    cancelledIds.push(appt.id);
  }

  return { cancelledCount: cancelledIds.length, cancelledIds };
};

module.exports = { previewLeave, applyLeave };
