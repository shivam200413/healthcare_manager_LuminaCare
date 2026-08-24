const AppointmentSlot = require('../models/AppointmentSlot');
const DoctorProfile = require('../models/DoctorProfile');
const { query } = require('../config/db');

const generateSlotsForDoctor = async (doctorId, daysAhead = 7) => {
  const profile = await DoctorProfile.findByUserId(doctorId);
  if (!profile) throw new Error('Doctor profile not found');

  const slots = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let d = 0; d < daysAhead; d++) {
    const date = new Date(today);
    date.setDate(today.getDate() + d);
    const dayOfWeek = date.getDay();
    if (!profile.working_days.includes(dayOfWeek)) continue;

    const slotDate = date.toISOString().split('T')[0];
    const leaveResult = await query(
      'SELECT id FROM doctor_leaves WHERE doctor_id = $1 AND leave_date = $2',
      [doctorId, slotDate]
    );
    if (leaveResult.rows.length > 0) continue;

    const [startH, startM] = profile.start_time.split(':').map(Number);
    const [endH, endM] = profile.end_time.split(':').map(Number);
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;
    const duration = profile.slot_duration_minutes;

    for (let m = startMinutes; m + duration <= endMinutes; m += duration) {
      const slotStart = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
      const slotEndM = m + duration;
      const slotEnd = `${String(Math.floor(slotEndM / 60)).padStart(2, '0')}:${String(slotEndM % 60).padStart(2, '0')}`;
      slots.push({ doctorId, slotDate, startTime: slotStart, endTime: slotEnd });
    }
  }

  if (slots.length > 0) {
    await AppointmentSlot.createBulk(slots);
  }
  return slots.length;
};

const generateSlotsForAllDoctors = async (daysAhead = 7) => {
  const result = await query('SELECT user_id FROM doctor_profiles WHERE is_active = TRUE', []);
  let total = 0;
  for (const row of result.rows) {
    total += await generateSlotsForDoctor(row.user_id, daysAhead);
  }
  return total;
};

module.exports = { generateSlotsForDoctor, generateSlotsForAllDoctors };
