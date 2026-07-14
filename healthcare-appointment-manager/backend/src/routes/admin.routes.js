const express = require('express');
const controller = require('../controllers/admin.controller');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const {
  createDoctorSchema,
  updateDoctorSchema,
  workingHoursSchema,
  leaveSchema,
} = require('../validators/admin.validator');

const router = express.Router();

// Every admin route requires authentication + ADMIN role.
router.use(authenticate, authorize('ADMIN'));

router.post('/doctors', validate(createDoctorSchema), controller.createDoctor);
router.get('/doctors', controller.listDoctors);
router.get('/doctors/:doctorId', controller.getDoctor);
router.put('/doctors/:doctorId', validate(updateDoctorSchema), controller.updateDoctor);
router.delete('/doctors/:doctorId', controller.deleteDoctor);

router.put(
  '/doctors/:doctorId/working-hours',
  validate(workingHoursSchema),
  controller.setWorkingHours
);

router.post('/doctors/:doctorId/leaves', validate(leaveSchema), controller.setLeave);
router.delete('/doctors/:doctorId/leaves/:leaveId', controller.removeLeave);

module.exports = router;
