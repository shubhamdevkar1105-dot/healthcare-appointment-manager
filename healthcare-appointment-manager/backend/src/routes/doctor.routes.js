const express = require('express');
const controller = require('../controllers/doctor.controller');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const {
  consultationNoteSchema,
  prescriptionSchema,
  todayQuerySchema,
} = require('../validators/doctor.validator');

const router = express.Router();

router.use(authenticate, authorize('DOCTOR'));

router.get('/appointments/today', validate(todayQuerySchema, 'query'), controller.getTodaysAppointments);
router.get('/appointments/:appointmentId', controller.getAppointmentDetails);
router.post(
  '/appointments/:appointmentId/notes',
  validate(consultationNoteSchema),
  controller.addConsultationNote
);
router.post(
  '/appointments/:appointmentId/prescriptions',
  validate(prescriptionSchema),
  controller.addPrescription
);
router.post('/appointments/:appointmentId/summary', controller.generatePatientSummary);

module.exports = router;
