import api from './api';

export const getTodaysAppointments = (date) =>
  api.get('/doctors/appointments/today', { params: date ? { date } : {} });
export const getAppointmentDetails = (appointmentId) =>
  api.get(`/doctors/appointments/${appointmentId}`);
export const addConsultationNote = (appointmentId, notes) =>
  api.post(`/doctors/appointments/${appointmentId}/notes`, { notes });
export const addPrescription = (appointmentId, data) =>
  api.post(`/doctors/appointments/${appointmentId}/prescriptions`, data);
export const generatePatientSummary = (appointmentId) =>
  api.post(`/doctors/appointments/${appointmentId}/summary`);
