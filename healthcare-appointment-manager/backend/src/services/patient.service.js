const prisma = require('../config/db');
const ApiError = require('../utils/ApiError');
const appointmentService = require('./appointment.service');

async function listDoctors({ specialization, name } = {}) {
  return prisma.doctor.findMany({
    where: {
      user: { isActive: true },
      ...(specialization && { specialization: { contains: specialization, mode: 'insensitive' } }),
      ...(name && { user: { is: { name: { contains: name, mode: 'insensitive' }, isActive: true } } }),
    },
    select: {
      id: true,
      specialization: true,
      bio: true,
      slotDurationMinutes: true,
      user: { select: { name: true, email: true } },
      workingHours: true,
    },
    orderBy: { specialization: 'asc' },
  });
}

async function getPatientByUserId(userId) {
  const patient = await prisma.patient.findUnique({ where: { userId } });
  if (!patient) throw ApiError.notFound('Patient profile not found');
  return patient;
}

async function getAvailableSlots(doctorId, date) {
  return appointmentService.getAvailableSlots(doctorId, date);
}

async function bookAppointment(userId, { doctorId, scheduledAt, symptomsText }) {
  const patient = await getPatientByUserId(userId);
  return appointmentService.bookAppointment({
    patientId: patient.id,
    doctorId,
    scheduledAt,
    symptomsText,
  });
}

async function cancelAppointment(userId, appointmentId, reason) {
  return appointmentService.cancelAppointment(appointmentId, userId, 'PATIENT', reason);
}

async function getHistory(userId) {
  const patient = await getPatientByUserId(userId);
  return appointmentService.listForPatient(patient.id);
}

module.exports = { listDoctors, getAvailableSlots, bookAppointment, cancelAppointment, getHistory };
