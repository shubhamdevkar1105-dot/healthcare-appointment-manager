const catchAsync = require('../utils/catchAsync');
const { sendSuccess } = require('../utils/apiResponse');
const patientService = require('../services/patient.service');

const listDoctors = catchAsync(async (req, res) => {
  const doctors = await patientService.listDoctors(req.query);
  return sendSuccess(res, 200, 'Doctors fetched', doctors);
});

const getAvailableSlots = catchAsync(async (req, res) => {
  const slots = await patientService.getAvailableSlots(req.params.doctorId, req.query.date);
  return sendSuccess(res, 200, 'Available slots fetched', slots);
});

const bookAppointment = catchAsync(async (req, res) => {
  const appointment = await patientService.bookAppointment(req.user.id, req.body);
  return sendSuccess(res, 201, 'Appointment booked successfully', appointment);
});

const cancelAppointment = catchAsync(async (req, res) => {
  const result = await patientService.cancelAppointment(
    req.user.id,
    req.params.appointmentId,
    req.body.reason
  );
  return sendSuccess(res, 200, 'Appointment cancelled', result);
});

const getHistory = catchAsync(async (req, res) => {
  const history = await patientService.getHistory(req.user.id);
  return sendSuccess(res, 200, 'Appointment history fetched', history);
});

module.exports = { listDoctors, getAvailableSlots, bookAppointment, cancelAppointment, getHistory };
