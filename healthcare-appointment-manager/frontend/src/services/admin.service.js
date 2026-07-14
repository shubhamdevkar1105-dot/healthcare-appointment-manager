import api from './api';

export const createDoctor = (data) => api.post('/admin/doctors', data);
export const listDoctors = () => api.get('/admin/doctors');
export const getDoctor = (doctorId) => api.get(`/admin/doctors/${doctorId}`);
export const updateDoctor = (doctorId, data) => api.put(`/admin/doctors/${doctorId}`, data);
export const deleteDoctor = (doctorId) => api.delete(`/admin/doctors/${doctorId}`);
export const setWorkingHours = (doctorId, workingHours) =>
  api.put(`/admin/doctors/${doctorId}/working-hours`, { workingHours });
export const setLeave = (doctorId, date, reason) =>
  api.post(`/admin/doctors/${doctorId}/leaves`, { date, reason });
export const removeLeave = (doctorId, leaveId) =>
  api.delete(`/admin/doctors/${doctorId}/leaves/${leaveId}`);
