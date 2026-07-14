const prisma = require('../config/db');
const emailService = require('../services/email.service');
const templates = require('../utils/emailTemplates');
const logger = require('../config/logger');

/**
 * Sends a reminder email for appointments happening in the next ~24 hours
 * that haven't already had a reminder sent (tracked via EmailLog).
 * Runs hourly on REMINDER_CRON_SCHEDULE.
 */
async function runAppointmentReminders() {
  const windowStart = new Date();
  const windowEnd = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const upcoming = await prisma.appointment.findMany({
    where: {
      scheduledAt: { gte: windowStart, lte: windowEnd },
      status: { in: ['CONFIRMED', 'RESCHEDULED'] },
    },
    include: {
      patient: { include: { user: true } },
      doctor: { include: { user: true } },
      emailLogs: { where: { type: 'APPOINTMENT_REMINDER' } },
    },
  });

  let sentCount = 0;
  for (const appt of upcoming) {
    if (appt.emailLogs.length > 0) continue; // reminder already sent for this appointment

    const { subject, html } = templates.appointmentReminder({
      patientName: appt.patient.user.name,
      doctorName: appt.doctor.user.name,
      scheduledAt: appt.scheduledAt,
    });

    await emailService.sendAndLog({
      toEmail: appt.patient.user.email,
      type: 'APPOINTMENT_REMINDER',
      subject,
      html,
      appointmentId: appt.id,
    });
    sentCount += 1;
  }

  if (sentCount > 0) logger.info(`Sent ${sentCount} appointment reminder(s)`);
  return sentCount;
}

/**
 * Sends a follow-up reminder ~3 days after a completed consultation,
 * once, per appointment.
 */
async function runFollowUpReminders() {
  const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
  const fourDaysAgo = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000);

  const completed = await prisma.appointment.findMany({
    where: {
      status: 'COMPLETED',
      scheduledAt: { gte: fourDaysAgo, lte: threeDaysAgo },
    },
    include: {
      patient: { include: { user: true } },
      doctor: { include: { user: true } },
      emailLogs: { where: { type: 'FOLLOW_UP_REMINDER' } },
    },
  });

  let sentCount = 0;
  for (const appt of completed) {
    if (appt.emailLogs.length > 0) continue;

    const { subject, html } = templates.followUpReminder({
      patientName: appt.patient.user.name,
      doctorName: appt.doctor.user.name,
    });

    await emailService.sendAndLog({
      toEmail: appt.patient.user.email,
      type: 'FOLLOW_UP_REMINDER',
      subject,
      html,
      appointmentId: appt.id,
    });
    sentCount += 1;
  }

  if (sentCount > 0) logger.info(`Sent ${sentCount} follow-up reminder(s)`);
  return sentCount;
}

module.exports = { runAppointmentReminders, runFollowUpReminders };
