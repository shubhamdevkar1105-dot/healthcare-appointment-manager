const catchAsync = require('../utils/catchAsync');
const { sendSuccess } = require('../utils/apiResponse');
const adminService = require('../services/admin.service');

const createDoctor = catchAsync(async (req, res) => {
  const doctor = await adminService.createDoctor(req.body);
  return sendSuccess(res, 201, 'Doctor created successfully', doctor);
});

const listDoctors = catchAsync(async (req, res) => {
  const doctors = await adminService.listDoctors();
  return sendSuccess(res, 200, 'Doctors fetched', doctors);
});

const getDoctor = catchAsync(async (req, res) => {
  const doctor = await adminService.getDoctorById(req.params.doctorId);
  return sendSuccess(res, 200, 'Doctor fetched', doctor);
});

const updateDoctor = catchAsync(async (req, res) => {
  const doctor = await adminService.updateDoctor(req.params.doctorId, req.body);
  return sendSuccess(res, 200, 'Doctor updated', doctor);
});

const deleteDoctor = catchAsync(async (req, res) => {
  const result = await adminService.deleteDoctor(req.params.doctorId);
  return sendSuccess(res, 200, 'Doctor deactivated', result);
});

const setWorkingHours = catchAsync(async (req, res) => {
  const hours = await adminService.setWorkingHours(req.params.doctorId, req.body.workingHours);
  return sendSuccess(res, 200, 'Working hours configured', hours);
});

const setLeave = catchAsync(async (req, res) => {
  const result = await adminService.setDoctorLeave(req.params.doctorId, req.body.date, req.body.reason);
  return sendSuccess(res, 201, 'Leave configured', result);
});

const removeLeave = catchAsync(async (req, res) => {
  const result = await adminService.removeDoctorLeave(req.params.doctorId, req.params.leaveId);
  return sendSuccess(res, 200, 'Leave removed', result);
});

module.exports = {
  createDoctor,
  listDoctors,
  getDoctor,
  updateDoctor,
  deleteDoctor,
  setWorkingHours,
  setLeave,
  removeLeave,
};
