const emailService = require('../services/email.service');
const logger = require('../config/logger');

/**
 * Safety-net retry for emails that permanently failed after their
 * in-request retry attempts (SMTP outage, etc). Runs hourly.
 */
async function runEmailRetry() {
  const count = await emailService.retryFailedEmails();
  if (count > 0) logger.info(`Retried ${count} previously failed email(s)`);
  return count;
}

module.exports = runEmailRetry;
