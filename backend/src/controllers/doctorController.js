const DoctorProfile = require('../models/DoctorProfile');
const AppointmentSlot = require('../models/AppointmentSlot');
const Appointment = require('../models/Appointment');
const { generateSlotsForDoctor } = require('../services/slotService');

const getAllDoctors = async (req, res, next) => {
  try {
    const { specialisation } = req.query;
    const doctors = await DoctorProfile.findAll({ specialisation });
    res.json({ doctors });
  } catch (err) { next(err); }
};

const getDoctorProfile = async (req, res, next) => {
  try {
    const { doctorId } = req.params;
    const profile = await DoctorProfile.findByUserId(doctorId);
    if (!profile) return res.status(404).json({ error: 'Doctor profile not found' });
    res.json({ profile });
  } catch (err) { next(err); }
};

const getDoctorSlots = async (req, res, next) => {
  try {
    const { doctorId } = req.params;
    const { date } = req.query;
    if (!date) return res.status(400).json({ error: 'date query parameter required (YYYY-MM-DD)' });
    const slots = await AppointmentSlot.findAvailableByDoctor(doctorId, date);
    res.json({ slots });
  } catch (err) { next(err); }
};

const getDoctorQueue = async (req, res, next) => {
  try {
    const doctorId = req.user.id;
    const { date } = req.query;
    const appointments = await Appointment.findByDoctor(doctorId, date);
    res.json({ appointments });
  } catch (err) { next(err); }
};

const generateSlots = async (req, res, next) => {
  try {
    const doctorId = req.params.doctorId || req.user.id;
    const { daysAhead = 7 } = req.body;
    const count = await generateSlotsForDoctor(doctorId, parseInt(daysAhead));
    res.json({ message: `Generated ${count} slots`, count });
  } catch (err) { next(err); }
};

module.exports = { getAllDoctors, getDoctorProfile, getDoctorSlots, getDoctorQueue, generateSlots };
