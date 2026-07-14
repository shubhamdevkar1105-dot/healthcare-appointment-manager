const catchAsync = require('../utils/catchAsync');
const { sendSuccess } = require('../utils/apiResponse');
const authService = require('../services/auth.service');

const register = catchAsync(async (req, res) => {
  const result = await authService.registerPatient(req.body);
  return sendSuccess(res, 201, 'Registration successful', result);
});

const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.login(email, password);
  return sendSuccess(res, 200, 'Login successful', result);
});

const refresh = catchAsync(async (req, res) => {
  const { refreshToken } = req.body;
  const tokens = await authService.refresh(refreshToken);
  return sendSuccess(res, 200, 'Token refreshed', tokens);
});

const changePassword = catchAsync(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  await authService.changePassword(req.user.id, currentPassword, newPassword);
  return sendSuccess(res, 200, 'Password changed successfully');
});

const me = catchAsync(async (req, res) => {
  const profile = await authService.getProfile(req.user.id, req.user.role);
  return sendSuccess(res, 200, 'Profile fetched', profile);
});

module.exports = { register, login, refresh, changePassword, me };
