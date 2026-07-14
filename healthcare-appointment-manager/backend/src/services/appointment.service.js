const prisma = require('../config/db');
const ApiError = require('../utils/ApiError');
const { calculateAvailableSlots } = require('../utils/slotCalculator');
const llmService = require('./llm.service');
const calendarService = require('./googleCalendar.service');
const emailService = require('./email.service');
const templates = require('../utils/emailTemplates');
const logger = require('../config/logger');

async function getAvailableSlots(doctorId, dateStr) {
  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    include: { workingHours: true },
  });
  if (!doctor) throw ApiError.notFound('Doctor not found');

  const date = new Date(dateStr);
  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(date);
  dayEnd.setHours(23, 59, 59, 999);

  const [leave, bookedAppointments] = await Promise.all([
    prisma.doctorLeave.findFirst({ where: { doctorId, date: dayStart } }),
    prisma.appointment.findMany({
      where: {
        doctorId,
        scheduledAt: { gte: dayStart, lte: dayEnd },
        status: { in: ['PENDING', 'CONFIRMED', 'RESCHEDULED'] },
      },
      select: { scheduledAt: true },
    }),
  ]);

  return calculateAvailableSlots({
    date: dayStart,
    workingHours: doctor.workingHours,
    slotDurationMinutes: doctor.slotDurationMinutes,
    bookedAppointments,
    isOnLeave: Boolean(leave),
  });
}

/**
 * Books an appointment. Uses a serializable-ish transactional check
 * (re-query inside the transaction + DB unique constraint on
 * [doctorId, scheduledAt]) to prevent double-booking under concurrent
 * requests — if two requests race, the unique constraint guarantees only
 * one succeeds and the other receives a clear conflict error.
 */
async function bookAppointment({ patientId, doctorId, scheduledAt, symptomsText }) {
  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    include: { workingHours: true, user: true },
  });
  if (!doctor) throw ApiError.notFound('Doctor not found');
  if (!doctor.user.isActive) throw ApiError.badRequest('This doctor is not currently accepting appointments');

  const patient = await prisma.patient.findUnique({ where: { id: patientId }, include: { user: true } });
  if (!patient) throw ApiError.notFound('Patient not found');

  const scheduledDate = new Date(scheduledAt);
  if (scheduledDate.getTime() < Date.now()) {
    throw ApiError.badRequest('Cannot book an appointment in the past');
  }

  const dayStart = new Date(scheduledDate);
  dayStart.setHours(0, 0, 0, 0);

  const onLeave = await prisma.doctorLeave.findFirst({ where: { doctorId, date: dayStart } });
  if (onLeave) throw ApiError.badRequest('Doctor is on leave on this date');

  let appointment;
  try {
    appointment = await prisma.$transaction(async (tx) => {
      const conflict = await tx.appointment.findFirst({
        where: {
          doctorId,
          scheduledAt: scheduledDate,
          status: { in: ['PENDING', 'CONFIRMED', 'RESCHEDULED'] },
        },
      });
      if (conflict) {
        throw ApiError.conflict('This slot was just booked by another patient. Please pick another slot.');
      }

      const created = await tx.appointment.create({
        data: {
          patientId,
          doctorId,
          scheduledAt: scheduledDate,
          durationMinutes: doctor.slotDurationMinutes,
          status: 'CONFIRMED',
          ...(symptomsText && { symptom: { create: { description: symptomsText } } }),
        },
        include: { symptom: true },
      });

      return created;
    });
  } catch (err) {
    // Unique constraint race fallback (belt-and-suspenders alongside the in-tx check above).
    if (err.code === 'P2002') {
      throw ApiError.conflict('This slot was just booked by another patient. Please pick another slot.');
    }
    throw err;
  }

  // ---- Side effects: run best-effort, never let failures roll back the booking ----

  if (symptomsText) {
    llmService
      .generatePreAppointmentSummary(symptomsText)
      .then((summary) =>
        prisma.aiSummary.create({
          data: {
            appointmentId: appointment.id,
            type: 'PRE_APPOINTMENT',
            chiefComplaint: summary.chiefComplaint,
            urgency: summary.urgency,
            followUpQuestions: summary.followUpQuestions,
            rawModelResponse: summary.rawModelResponse,
          },
        })
      )
      .catch((err) => logger.error('Pre-appointment AI summary failed', { error: err.message }));
  }

  const endTime = new Date(scheduledDate.getTime() + doctor.slotDurationMinutes * 60000);
  calendarService
    .createEvent({
      summary: `Appointment: ${patient.user.name} with Dr. ${doctor.userId}`,
      description: symptomsText ? `Symptoms: ${symptomsText}` : 'Healthcare appointment',
      startTime: scheduledDate,
      endTime,
      attendeeEmails: [patient.user.email],
    })
    .then((eventId) => {
      if (eventId) {
        return prisma.appointment.update({ where: { id: appointment.id }, data: { googleEventId: eventId } });
      }
      return null;
    })
    .catch((err) => logger.error('Calendar event creation failed', { error: err.message }));

  const doctorUser = await prisma.user.findUnique({ where: { id: doctor.userId } });
  const { subject, html } = templates.appointmentConfirmation({
    patientName: patient.user.name,
    doctorName: doctorUser.name,
    scheduledAt: scheduledDate,
  });
  emailService
    .sendAndLog({
      toEmail: patient.user.email,
      type: 'APPOINTMENT_CONFIRMATION',
      subject,
      html,
      appointmentId: appointment.id,
    })
    .catch((err) => logger.error('Confirmation email failed', { error: err.message }));

  return appointment;
}

async function cancelAppointment(appointmentId, actorUserId, actorRole, reason) {
  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      patient: { include: { user: true } },
      doctor: { include: { user: true } },
    },
  });
  if (!appointment) throw ApiError.notFound('Appointment not found');

  const isOwner =
    (actorRole === 'PATIENT' && appointment.patient.userId === actorUserId) ||
    (actorRole === 'DOCTOR' && appointment.doctor.userId === actorUserId) ||
    actorRole === 'ADMIN';
  if (!isOwner) throw ApiError.forbidden('You cannot cancel this appointment');

  if (appointment.status === 'CANCELLED') {
    throw ApiError.badRequest('Appointment is already cancelled');
  }

  const updated = await prisma.appointment.update({
    where: { id: appointmentId },
    data: { status: 'CANCELLED', cancelReason: reason || null },
  });

  if (appointment.googleEventId) {
    calendarService
      .deleteEvent(appointment.googleEventId)
      .catch((err) => logger.error('Calendar event deletion failed', { error: err.message }));
  }

  const { subject, html } = templates.appointmentCancellation({
    patientName: appointment.patient.user.name,
    doctorName: appointment.doctor.user.name,
    scheduledAt: appointment.scheduledAt,
    reason,
  });
  emailService
    .sendAndLog({
      toEmail: appointment.patient.user.email,
      type: 'APPOINTMENT_CANCELLATION',
      subject,
      html,
      appointmentId: appointment.id,
    })
    .catch((err) => logger.error('Cancellation email failed', { error: err.message }));

  return updated;
}

/**
 * Called when a doctor is marked on leave for a date. Cancels every
 * affected appointment and notifies each patient by email.
 */
async function handleDoctorLeave(doctorId, date) {
  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(date);
  dayEnd.setHours(23, 59, 59, 999);

  const affected = await prisma.appointment.findMany({
    where: {
      doctorId,
      scheduledAt: { gte: dayStart, lte: dayEnd },
      status: { in: ['PENDING', 'CONFIRMED', 'RESCHEDULED'] },
    },
    include: { patient: { include: { user: true } }, doctor: { include: { user: true } } },
  });

  for (const appt of affected) {
    await prisma.appointment.update({
      where: { id: appt.id },
      data: { status: 'CANCELLED', cancelReason: 'Doctor on leave' },
    });

    if (appt.googleEventId) {
      calendarService
        .deleteEvent(appt.googleEventId)
        .catch((err) => logger.error('Calendar event deletion failed', { error: err.message }));
    }

    const { subject, html } = templates.leaveNotification({
      patientName: appt.patient.user.name,
      doctorName: appt.doctor.user.name,
      oldScheduledAt: appt.scheduledAt,
    });
    emailService
      .sendAndLog({
        toEmail: appt.patient.user.email,
        type: 'LEAVE_NOTIFICATION',
        subject,
        html,
        appointmentId: appt.id,
      })
      .catch((err) => logger.error('Leave notification email failed', { error: err.message }));
  }

  return affected;
}

async function listForPatient(patientId) {
  return prisma.appointment.findMany({
    where: { patientId },
    include: {
      doctor: { include: { user: { select: { name: true, email: true } } } },
      symptom: true,
      aiSummaries: true,
      consultationNote: true,
      prescriptions: true,
    },
    orderBy: { scheduledAt: 'desc' },
  });
}

async function listForDoctor(doctorId, { date } = {}) {
  const where = { doctorId };
  if (date) {
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);
    where.scheduledAt = { gte: dayStart, lte: dayEnd };
  }

  return prisma.appointment.findMany({
    where,
    include: {
      patient: { include: { user: { select: { name: true, email: true, phone: true } } } },
      symptom: true,
      aiSummaries: true,
      consultationNote: true,
      prescriptions: true,
    },
    orderBy: { scheduledAt: 'asc' },
  });
}

async function getById(appointmentId) {
  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      patient: { include: { user: { select: { name: true, email: true, phone: true } } } },
      doctor: { include: { user: { select: { name: true, email: true } } } },
      symptom: true,
      aiSummaries: true,
      consultationNote: true,
      prescriptions: { include: { medicationReminders: true } },
    },
  });
  if (!appointment) throw ApiError.notFound('Appointment not found');
  return appointment;
}

module.exports = {
  getAvailableSlots,
  bookAppointment,
  cancelAppointment,
  handleDoctorLeave,
  listForPatient,
  listForDoctor,
  getById,
};
