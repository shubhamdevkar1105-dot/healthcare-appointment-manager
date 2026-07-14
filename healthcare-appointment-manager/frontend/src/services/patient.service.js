import api from './api';

export const listDoctors = (params) => api.get('/patients/doctors', { params });
export const getAvailableSlots = (doctorId, date) =>
  api.get(`/patients/doctors/${doctorId}/slots`, { params: { date } });
export const bookAppointment = (data) => api.post('/patients/appointments', data);
export const cancelAppointment = (appointmentId, reason) =>
  api.post(`/patients/appointments/${appointmentId}/cancel`, { reason });
export const getHistory = () => api.get('/patients/appointments/history');
