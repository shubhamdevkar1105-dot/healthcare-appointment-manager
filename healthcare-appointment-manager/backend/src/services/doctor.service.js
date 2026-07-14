const prisma = require('../config/db');
const ApiError = require('../utils/ApiError');
const appointmentService = require('./appointment.service');
const llmService = require('./llm.service');
const { generateReminderSchedule } = require('../utils/medicationScheduler');

async function getDoctorByUserId(userId) {
  const doctor = await prisma.doctor.findUnique({ where: { userId } });
  if (!doctor) throw ApiError.notFound('Doctor profile not found');
  return doctor;
}

async function getTodaysAppointments(userId, date) {
  const doctor = await getDoctorByUserId(userId);
  return appointmentService.listForDoctor(doctor.id, { date: date || new Date() });
}

async function getAppointmentDetails(userId, appointmentId) {
  const doctor = await getDoctorByUserId(userId);
  const appointment = await appointmentService.getById(appointmentId);
  if (appointment.doctorId !== doctor.id) {
    throw ApiError.forbidden('You do not have access to this appointment');
  }
  return appointment;
}

async function addConsultationNote(userId, appointmentId, notes) {
  const doctor = await getDoctorByUserId(userId);
  const appointment = await prisma.appointment.findUnique({ where: { id: appointmentId } });
  if (!appointment) throw ApiError.notFound('Appointment not found');
  if (appointment.doctorId !== doctor.id) throw ApiError.forbidden('You do not have access to this appointment');

  const note = await prisma.$transaction(async (tx) => {
    const created = await tx.consultationNote.upsert({
      where: { appointmentId },
      update: { notes },
      create: { appointmentId, doctorId: doctor.id, notes },
    });
    await tx.appointment.update({ where: { id: appointmentId }, data: { status: 'COMPLETED' } });
    return created;
  });

  return note;
}

async function addPrescription(userId, appointmentId, data) {
  const doctor = await getDoctorByUserId(userId);
  const appointment = await prisma.appointment.findUnique({ where: { id: appointmentId } });
  if (!appointment) throw ApiError.notFound('Appointment not found');
  if (appointment.doctorId !== doctor.id) throw ApiError.forbidden('You do not have access to this appointment');

  const reminderTimes = generateReminderSchedule({
    startDate: data.startDate,
    durationDays: data.durationDays,
    frequencyPerDay: data.frequencyPerDay,
  });

  return prisma.$transaction(async (tx) => {
    const prescription = await tx.prescription.create({
      data: {
        appointmentId,
        doctorId: doctor.id,
        medicationName: data.medicationName,
        dosage: data.dosage,
        frequencyPerDay: data.frequencyPerDay,
        durationDays: data.durationDays,
        instructions: data.instructions,
        startDate: new Date(data.startDate),
      },
    });

    await tx.medicationReminder.createMany({
      data: reminderTimes.map((scheduledAt) => ({ prescriptionId: prescription.id, scheduledAt })),
    });

    return prescription;
  });
}

/**
 * Generates the post-consultation patient-friendly summary via LLM and
 * persists it as an AiSummary of type POST_CONSULTATION.
 */
async function generatePatientSummary(userId, appointmentId) {
  const doctor = await getDoctorByUserId(userId);
  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: { consultationNote: true, prescriptions: true },
  });
  if (!appointment) throw ApiError.notFound('Appointment not found');
  if (appointment.doctorId !== doctor.id) throw ApiError.forbidden('You do not have access to this appointment');
  if (!appointment.consultationNote) {
    throw ApiError.badRequest('Add consultation notes before generating a patient summary');
  }

  const result = await llmService.generatePatientFriendlySummary(
    appointment.consultationNote.notes,
    appointment.prescriptions
  );

  const summary = await prisma.aiSummary.create({
    data: {
      appointmentId,
      type: 'POST_CONSULTATION',
      patientSummary: result.patientSummary,
      rawModelResponse: result.rawModelResponse,
    },
  });

  return summary;
}

module.exports = {
  getTodaysAppointments,
  getAppointmentDetails,
  addConsultationNote,
  addPrescription,
  generatePatientSummary,
};
