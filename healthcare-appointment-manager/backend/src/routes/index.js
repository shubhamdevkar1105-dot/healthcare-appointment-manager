const express = require('express');

const router = express.Router();

// Health check for uptime monitoring / load balancers.
router.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'API is healthy', timestamp: new Date().toISOString() });
});

router.use('/auth', require('./auth.routes'));
router.use('/admin', require('./admin.routes'));
router.use('/patients', require('./patient.routes'));
router.use('/doctors', require('./doctor.routes'));

module.exports = router;
