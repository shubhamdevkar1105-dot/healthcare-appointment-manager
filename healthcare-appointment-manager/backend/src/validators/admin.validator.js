const Joi = require('joi');

const createDoctorSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().trim().email().required(),
  password: Joi.string().min(8).max(128).required(),
  phone: Joi.string().trim().max(20).optional(),
  specialization: Joi.string().trim().min(2).max(100).required(),
  bio: Joi.string().max(1000).optional(),
  slotDurationMinutes: Joi.number().integer().min(5).max(180).default(30),
});

const updateDoctorSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).optional(),
  phone: Joi.string().trim().max(20).optional(),
  specialization: Joi.string().trim().min(2).max(100).optional(),
  bio: Joi.string().max(1000).optional(),
  slotDurationMinutes: Joi.number().integer().min(5).max(180).optional(),
  isActive: Joi.boolean().optional(),
}).min(1);

const workingHoursSchema = Joi.object({
  workingHours: Joi.array()
    .items(
      Joi.object({
        dayOfWeek: Joi.string()
          .valid('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY')
          .required(),
        startTime: Joi.string()
          .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
          .required(),
        endTime: Joi.string()
          .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
          .required(),
      })
    )
    .min(1)
    .required(),
});

const leaveSchema = Joi.object({
  date: Joi.date().iso().required(),
  reason: Joi.string().max(255).optional(),
});

module.exports = { createDoctorSchema, updateDoctorSchema, workingHoursSchema, leaveSchema };
