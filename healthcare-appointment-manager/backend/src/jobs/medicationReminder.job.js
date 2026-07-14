const prisma = require('../config/db');
const emailService = require('../services/email.service');
const templates = require('../utils/emailTemplates');
const logger = require('../config/logger');

/**
 * Finds medication reminders due in the last window (up to "now") that
 * haven't been sent yet, emails the patient, and marks them sent.
 * Runs on MEDICATION_CRON_SCHEDULE (default every 15 minutes).
 */
async function runMedicationReminders() {
  const due = await prisma.medicationReminder.findMany({
    where: { sent: false, scheduledAt: { lte: new Date() } },
    include: {
      prescription: {
        include: {
          appointment: { include: { patient: { include: { user: true } } } },
        },
      },
    },
    take: 200,
  });

  for (const reminder of due) {
    const patientUser = reminder.prescription.appointment.patient.user;
    const { subject, html } = templates.medicationReminder({
      patientName: patientUser.name,
      medicationName: reminder.prescription.medicationName,
      dosage: reminder.prescription.dosage,
    });

    const result = await emailService.sendAndLog({
      toEmail: patientUser.email,
      type: 'MEDICATION_REMINDER',
      subject,
      html,
      appointmentId: reminder.prescription.appointmentId,
    });

    if (result.success) {
      await prisma.medicationReminder.update({
        where: { id: reminder.id },
        data: { sent: true, sentAt: new Date() },
      });
    }
  }

  if (due.length > 0) {
    logger.info(`Processed ${due.length} medication reminder(s)`);
  }
  return due.length;
}

module.exports = runMedicationReminders;
