const Joi = require('joi');

const consultationNoteSchema = Joi.object({
  notes: Joi.string().trim().min(3).max(5000).required(),
});

const prescriptionSchema = Joi.object({
  medicationName: Joi.string().trim().min(2).max(150).required(),
  dosage: Joi.string().trim().min(1).max(100).required(),
  frequencyPerDay: Joi.number().integer().min(1).max(10).required(),
  durationDays: Joi.number().integer().min(1).max(365).required(),
  instructions: Joi.string().max(500).optional(),
  startDate: Joi.date().iso().required(),
});

const todayQuerySchema = Joi.object({
  date: Joi.date().iso().optional(),
});

module.exports = { consultationNoteSchema, prescriptionSchema, todayQuerySchema };
