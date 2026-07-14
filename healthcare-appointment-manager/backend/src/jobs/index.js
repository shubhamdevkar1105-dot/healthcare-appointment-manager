const cron = require('node-cron');
const env = require('../config/env');
const logger = require('../config/logger');
const runMedicationReminders = require('./medicationReminder.job');
const { runAppointmentReminders, runFollowUpReminders } = require('./appointmentReminder.job');
const runEmailRetry = require('./emailRetry.job');

/**
 * Wraps a job function so an uncaught error in one run never crashes the
 * process or prevents the next scheduled run.
 */
function safeRun(name, fn) {
  return async () => {
    try {
      await fn();
    } catch (err) {
      logger.error(`Cron job "${name}" failed`, { error: err.message });
    }
  };
}

function registerCronJobs() {
  cron.schedule(env.cron.medicationSchedule, safeRun('medicationReminders', runMedicationReminders));
  cron.schedule(env.cron.reminderSchedule, safeRun('appointmentReminders', runAppointmentReminders));
  cron.schedule(env.cron.reminderSchedule, safeRun('followUpReminders', runFollowUpReminders));
  cron.schedule('0 * * * *', safeRun('emailRetry', runEmailRetry)); // hourly

  logger.info('Cron jobs registered', {
    medication: env.cron.medicationSchedule,
    reminders: env.cron.reminderSchedule,
  });
}

module.exports = registerCronJobs;
