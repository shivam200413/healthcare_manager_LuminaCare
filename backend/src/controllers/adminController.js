const User = require('../models/User');
const DoctorProfile = require('../models/DoctorProfile');
const { previewLeave, applyLeave } = require('../services/leaveService');
const { generateSlotsForDoctor } = require('../services/slotService');
const { query } = require('../config/db');

const createDoctor = async (req, res, next) => {
  try {
    const { name, email, password, phone, specialisation, qualification,
            experienceYears, workingDays, startTime, endTime,
            slotDurationMinutes, consultationFee, bio } = req.body;
    const existing = await User.findByEmail(email);
    if (existing) return res.status(409).json({ error: 'Email already registered' });
    const user = await User.create({ name, email, password: password || 'Doctor@123', role: 'doctor', phone });
    const profile = await DoctorProfile.create({
      userId: user.id, specialisation, qualification, experienceYears,
      workingDays, startTime, endTime, slotDurationMinutes, consultationFee, bio
    });
    await generateSlotsForDoctor(user.id, 7);
    res.status(201).json({ message: 'Doctor created', user, profile });
  } catch (err) { next(err); }
};

const updateDoctorProfile = async (req, res, next) => {
  try {
    const { doctorId } = req.params;
    const profile = await DoctorProfile.update(doctorId, req.body);
    if (!profile) return res.status(404).json({ error: 'Doctor profile not found' });
    res.json({ message: 'Profile updated', profile });
  } catch (err) { next(err); }
};

const listDoctors = async (req, res, next) => {
  try {
    const doctors = await DoctorProfile.findAll(req.query);
    res.json({ doctors });
  } catch (err) { next(err); }
};

const listUsers = async (req, res, next) => {
  try {
    const { role } = req.query;
    const users = await User.findAll(role);
    res.json({ users });
  } catch (err) { next(err); }
};

const getDoctorSlotSchedule = async (req, res, next) => {
  try {
    const { doctorId } = req.params;
    const { startDate, endDate } = req.query;
    const start = startDate || new Date().toISOString().split('T')[0];
    const end = endDate || (() => { const d = new Date(); d.setDate(d.getDate() + 7); return d.toISOString().split('T')[0]; })();
    const result = await query(
      `SELECT s.*, u.name AS doctor_name FROM appointment_slots s
       JOIN users u ON u.id = s.doctor_id
       WHERE s.doctor_id = $1 AND s.slot_date BETWEEN $2 AND $3
       ORDER BY s.slot_date, s.start_time`,
      [doctorId, start, end]
    );
    res.json({ slots: result.rows });
  } catch (err) { next(err); }
};

const previewDoctorLeave = async (req, res, next) => {
  try {
    const { doctorId } = req.params;
    const { leaveDate } = req.query;
    if (!leaveDate) return res.status(400).json({ error: 'leaveDate is required' });
    const preview = await previewLeave(doctorId, leaveDate);
    res.json({ preview });
  } catch (err) { next(err); }
};

const applyDoctorLeave = async (req, res, next) => {
  try {
    const { doctorId } = req.params;
    const { leaveDate, reason } = req.body;
    if (!leaveDate) return res.status(400).json({ error: 'leaveDate is required' });
    const result = await applyLeave(doctorId, leaveDate, reason, req.user.id);
    res.json({ message: 'Leave applied successfully', ...result });
  } catch (err) { next(err); }
};

const getDashboardStats = async (req, res, next) => {
  try {
    const stats = await query(`
      SELECT
        (SELECT COUNT(*) FROM users WHERE role = 'patient') AS total_patients,
        (SELECT COUNT(*) FROM users WHERE role = 'doctor') AS total_doctors,
        (SELECT COUNT(*) FROM appointments WHERE status = 'confirmed') AS confirmed_appointments,
        (SELECT COUNT(*) FROM appointments WHERE status = 'completed') AS completed_appointments,
        (SELECT COUNT(*) FROM appointment_slots WHERE status = 'available' AND slot_date >= CURRENT_DATE) AS available_slots
    `);
    res.json({ stats: stats.rows[0] });
  } catch (err) { next(err); }
};

module.exports = { createDoctor, updateDoctorProfile, listDoctors, listUsers, getDoctorSlotSchedule, previewDoctorLeave, applyDoctorLeave, getDashboardStats };
