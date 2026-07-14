const express = require('express');
const controller = require('../controllers/patient.controller');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const {
  slotsQuerySchema,
  bookAppointmentSchema,
  cancelAppointmentSchema,
} = require('../validators/patient.validator');

const router = express.Router();

router.use(authenticate, authorize('PATIENT'));

router.get('/doctors', controller.listDoctors);
router.get('/doctors/:doctorId/slots', validate(slotsQuerySchema, 'query'), controller.getAvailableSlots);
router.post('/appointments', validate(bookAppointmentSchema), controller.bookAppointment);
router.post(
  '/appointments/:appointmentId/cancel',
  validate(cancelAppointmentSchema),
  controller.cancelAppointment
);
router.get('/appointments/history', controller.getHistory);

module.exports = router;
