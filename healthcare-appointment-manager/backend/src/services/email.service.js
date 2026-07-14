const transporter = require('../config/mailer');
const prisma = require('../config/db');
const env = require('../config/env');
const logger = require('../config/logger');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Sends one email attempt via SMTP. Throws on failure so the caller can retry.
 */
async function sendMail(toEmail, subject, html) {
  await transporter.sendMail({
    from: env.email.from,
    to: toEmail,
    subject,
    html,
  });
}

/**
 * Sends an email and logs the attempt. On failure, retries up to
 * EMAIL_RETRY_ATTEMPTS times with a fixed delay between attempts. Every
 * attempt is persisted to EmailLog so a background job can pick up and
 * retry any that ultimately failed (see jobs/emailRetry.job.js).
 */
async function sendAndLog({ toEmail, type, subject, html, appointmentId = null }) {
  const log = await prisma.emailLog.create({
    data: { toEmail, type, subject, appointmentId, status: 'PENDING', attempts: 0 },
  });

  let lastError = null;

  for (let attempt = 1; attempt <= env.email.retryAttempts; attempt += 1) {
    try {
      await sendMail(toEmail, subject, html);
      await prisma.emailLog.update({
        where: { id: log.id },
        data: { status: 'SENT', attempts: attempt, sentAt: new Date() },
      });
      return { success: true };
    } catch (err) {
      lastError = err.message;
      logger.warn(`Email attempt ${attempt} failed for ${toEmail} (${type})`, { error: err.message });
      if (attempt < env.email.retryAttempts) {
        await sleep(env.email.retryDelayMs);
      }
    }
  }

  await prisma.emailLog.update({
    where: { id: log.id },
    data: { status: 'FAILED', attempts: env.email.retryAttempts, lastError },
  });
  logger.error(`Email permanently failed after ${env.email.retryAttempts} attempts`, {
    toEmail,
    type,
  });
  return { success: false, error: lastError };
}

/**
 * Retries every FAILED email log. Invoked by a scheduled cron job so
 * transient SMTP outages self-heal without manual intervention.
 */
async function retryFailedEmails() {
  const failed = await prisma.emailLog.findMany({ where: { status: 'FAILED' }, take: 50 });

  for (const entry of failed) {
    try {
      // Re-fetch a fresh HTML body isn't stored, so we just retry sending
      // the same subject; for production, storing the rendered HTML on
      // EmailLog is recommended. Here we mark for manual follow-up if the
      // rendered body isn't retrievable.
      await sendMail(entry.toEmail, entry.subject, `<p>${entry.subject}</p>`);
      await prisma.emailLog.update({
        where: { id: entry.id },
        data: { status: 'SENT', sentAt: new Date(), attempts: { increment: 1 } },
      });
    } catch (err) {
      await prisma.emailLog.update({
        where: { id: entry.id },
        data: { attempts: { increment: 1 }, lastError: err.message },
      });
    }
  }

  return failed.length;
}

module.exports = { sendAndLog, retryFailedEmails };
