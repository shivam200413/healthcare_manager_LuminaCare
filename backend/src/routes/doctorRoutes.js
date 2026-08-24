const router = require('express').Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const { getAllDoctors, getDoctorProfile, getDoctorSlots, getDoctorQueue, generateSlots } = require('../controllers/doctorController');

router.get('/', getAllDoctors);
router.get('/:doctorId/profile', getDoctorProfile);
router.get('/:doctorId/slots', getDoctorSlots);
router.get('/queue/today', requireAuth, requireRole('doctor'), getDoctorQueue);
router.post('/slots/generate', requireAuth, requireRole('doctor', 'admin'), generateSlots);

module.exports = router;
