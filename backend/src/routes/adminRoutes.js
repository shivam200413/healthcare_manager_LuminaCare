const router = require('express').Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const { createDoctor, updateDoctorProfile, listDoctors, listUsers, getDoctorSlotSchedule, previewDoctorLeave, applyDoctorLeave, getDashboardStats } = require('../controllers/adminController');

router.use(requireAuth, requireRole('admin'));

router.get('/stats', getDashboardStats);
router.get('/users', listUsers);
router.get('/doctors', listDoctors);
router.post('/doctors', createDoctor);
router.patch('/doctors/:doctorId', updateDoctorProfile);
router.get('/doctors/:doctorId/slots', getDoctorSlotSchedule);
router.get('/doctors/:doctorId/leave/preview', previewDoctorLeave);
router.post('/doctors/:doctorId/leave', applyDoctorLeave);

module.exports = router;
