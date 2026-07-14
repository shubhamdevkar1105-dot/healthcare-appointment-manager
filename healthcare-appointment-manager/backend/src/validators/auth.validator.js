const Joi = require('joi');

// Patients self-register. Admin/Doctor accounts are created by an Admin (Step 6),
// so public registration is restricted to the PATIENT role.
const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().trim().email().required(),
  password: Joi.string().min(8).max(128).required(),
  phone: Joi.string().trim().max(20).optional(),
  dateOfBirth: Joi.date().iso().optional(),
  gender: Joi.string().valid('MALE', 'FEMALE', 'OTHER').optional(),
  address: Joi.string().max(255).optional(),
});

const loginSchema = Joi.object({
  email: Joi.string().trim().email().required(),
  password: Joi.string().required(),
});

const refreshSchema = Joi.object({
  refreshToken: Joi.string().required(),
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(8).max(128).required(),
});

module.exports = { registerSchema, loginSchema, refreshSchema, changePasswordSchema };
