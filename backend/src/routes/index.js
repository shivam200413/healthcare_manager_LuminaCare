const router = require('express').Router();

router.use('/auth', require('./authRoutes'));
router.use('/doctors', require('./doctorRoutes'));
router.use('/appointments', require('./appointmentRoutes'));
router.use('/admin', require('./adminRoutes'));
router.use('/calendar', require('./googleCalendarRoutes'));

module.exports = router;
