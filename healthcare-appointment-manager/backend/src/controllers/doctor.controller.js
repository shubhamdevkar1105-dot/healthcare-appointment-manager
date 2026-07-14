const catchAsync = require('../utils/catchAsync');
const { sendSuccess } = require('../utils/apiResponse');
const doctorService = require('../services/doctor.service');

const getTodaysAppointments = catchAsync(async (req, res) => {
  const appointments = await doctorService.getTodaysAppointments(req.user.id, req.query.date);
  return sendSuccess(res, 200, "Today's appointments fetched", appointments);
});

const getAppointmentDetails = catchAsync(async (req, res) => {
  const appointment = await doctorService.getAppointmentDetails(req.user.id, req.params.appointmentId);
  return sendSuccess(res, 200, 'Appointment details fetched', appointment);
});

const addConsultationNote = catchAsync(async (req, res) => {
  const note = await doctorService.addConsultationNote(req.user.id, req.params.appointmentId, req.body.notes);
  return sendSuccess(res, 201, 'Consultation note saved', note);
});

const addPrescription = catchAsync(async (req, res) => {
  const prescription = await doctorService.addPrescription(req.user.id, req.params.appointmentId, req.body);
  return sendSuccess(res, 201, 'Prescription added', prescription);
});

const generatePatientSummary = catchAsync(async (req, res) => {
  const summary = await doctorService.generatePatientSummary(req.user.id, req.params.appointmentId);
  return sendSuccess(res, 201, 'Patient-friendly summary generated', summary);
});

module.exports = {
  getTodaysAppointments,
  getAppointmentDetails,
  addConsultationNote,
  addPrescription,
  generatePatientSummary,
};
