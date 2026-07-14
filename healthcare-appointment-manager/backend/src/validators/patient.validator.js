const Joi = require('joi');

const searchDoctorsSchema = Joi.object({
  specialization: Joi.string().trim().optional(),
  name: Joi.string().trim().optional(),
});

const slotsQuerySchema = Joi.object({
  date: Joi.date().iso().required(),
});

const bookAppointmentSchema = Joi.object({
  doctorId: Joi.string().uuid().required(),
  scheduledAt: Joi.date().iso().required(),
  symptomsText: Joi.string().trim().min(3).max(2000).required(),
});

const cancelAppointmentSchema = Joi.object({
  reason: Joi.string().max(255).optional(),
});

module.exports = {
  searchDoctorsSchema,
  slotsQuerySchema,
  bookAppointmentSchema,
  cancelAppointmentSchema,
};
