const Appointment = require('../models/Appointment');
const AppointmentSlot = require('../models/AppointmentSlot');
const User = require('../models/User');
const NotificationJob = require('../models/NotificationJob');
const { generatePreVisitSummary, generatePostVisitSummary } = require('../services/llmService');
const { scheduleMedicationReminders } = require('../services/notificationService');
const { query } = require('../config/db');

const holdSlot = async (req, res, next) => {
  try {
    const { slotId } = req.body;
    if (!slotId) return res.status(400).json({ error: 'slotId is required' });
    const slot = await AppointmentSlot.holdSlot(slotId, req.user.id);
    if (!slot) return res.status(409).json({ error: 'Slot is no longer available' });
    res.json({ message: 'Slot held for 5 minutes', slot, heldUntil: slot.held_until });
  } catch (err) { next(err); }
};

const confirmBooking = async (req, res, next) => {
  try {
    const { slotId, symptoms } = req.body;
    if (!slotId) return res.status(400).json({ error: 'slotId is required' });

    const slot = await AppointmentSlot.confirmSlot(slotId, req.user.id);
    if (!slot) return res.status(409).json({ error: 'Hold expired or slot unavailable. Please hold the slot again.' });

    const appointment = await Appointment.create({
      slotId: slot.id, patientId: req.user.id, doctorId: slot.doctor_id,
      appointmentDate: slot.slot_date, startTime: slot.start_time, endTime: slot.end_time, symptoms,
    });

    if (symptoms) {
      generatePreVisitSummary(symptoms).then(async (summary) => {
        await Appointment.updateLLMPreVisit(appointment.id, summary);
      }).catch(err => console.error('[Booking] Pre-visit LLM error:', err.message));
    }

    const fullAppt = await Appointment.findById(appointment.id);

    await NotificationJob.create({
      type: 'confirmation_email',
      payload: {
        patientEmail: fullAppt.patient_email,
        patientName: fullAppt.patient_name,
        doctorName: fullAppt.doctor_name,
        specialisation: fullAppt.specialisation,
        appointmentDate: slot.slot_date,
        startTime: slot.start_time,
        endTime: slot.end_time,
      },
    });

    if (req.user.google_calendar_connected) {
      const startDT = new Date(`${slot.slot_date}T${slot.start_time}:00Z`).toISOString();
      const endDT = new Date(`${slot.slot_date}T${slot.end_time}:00Z`).toISOString();
      await NotificationJob.create({
        type: 'google_calendar_sync',
        payload: {
          userId: req.user.id,
          eventData: {
            summary: `Doctor Appointment with Dr. ${fullAppt.doctor_name}`,
            description: `Specialisation: ${fullAppt.specialisation}\nSymptoms: ${symptoms || 'N/A'}`,
            startDateTime: startDT,
            endDateTime: endDT,
          },
        },
      });
    }

    res.status(201).json({ message: 'Appointment confirmed', appointment: fullAppt });
  } catch (err) { next(err); }
};

const getPatientAppointments = async (req, res, next) => {
  try {
    const { status } = req.query;
    const appointments = await Appointment.findByPatient(req.user.id, status);
    res.json({ appointments });
  } catch (err) { next(err); }
};

const getAppointmentById = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ error: 'Appointment not found' });
    if (req.user.role === 'patient' && appointment.patient_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    if (req.user.role === 'doctor' && appointment.doctor_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    res.json({ appointment });
  } catch (err) { next(err); }
};

const submitPostVisit = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { clinicalNotes, prescriptions } = req.body;
    if (!clinicalNotes) return res.status(400).json({ error: 'clinicalNotes is required' });

    const appointment = await Appointment.findById(id);
    if (!appointment) return res.status(404).json({ error: 'Appointment not found' });
    if (appointment.doctor_id !== req.user.id) return res.status(403).json({ error: 'Access denied' });

    const { postVisitSummary, followUpChecklist } = await generatePostVisitSummary(clinicalNotes, prescriptions || []);
    const updated = await Appointment.updatePostVisit(id, {
      clinicalNotes, postVisitSummary, followUpChecklist, prescriptions: prescriptions || [],
    });

    if (prescriptions && prescriptions.length > 0) {
      const patient = await User.findById(appointment.patient_id);
      await scheduleMedicationReminders(id, appointment.patient_id, patient.email, patient.name, prescriptions);
    }

    res.json({ message: 'Post-visit notes saved', appointment: updated });
  } catch (err) { next(err); }
};

const cancelAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const appointment = await Appointment.findById(id);
    if (!appointment) return res.status(404).json({ error: 'Appointment not found' });
    if (req.user.role === 'patient' && appointment.patient_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    const updated = await Appointment.updateStatus(id, 'cancelled');
    await query(
      `UPDATE appointment_slots SET status = 'available', updated_at = NOW() WHERE id = $1`,
      [appointment.slot_id]
    );
    res.json({ message: 'Appointment cancelled', appointment: updated });
  } catch (err) { next(err); }
};

module.exports = { holdSlot, confirmBooking, getPatientAppointments, getAppointmentById, submitPostVisit, cancelAppointment };
