const router = require('express').Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const { holdSlot, confirmBooking, getPatientAppointments, getAppointmentById, submitPostVisit, cancelAppointment } = require('../controllers/appointmentController');

router.post('/hold', requireAuth, requireRole('patient'), holdSlot);
router.post('/confirm', requireAuth, requireRole('patient'), confirmBooking);
router.get('/my', requireAuth, requireRole('patient'), getPatientAppointments);
router.get('/:id', requireAuth, getAppointmentById);
router.post('/:id/post-visit', requireAuth, requireRole('doctor'), submitPostVisit);
router.patch('/:id/cancel', requireAuth, cancelAppointment);

module.exports = router;
