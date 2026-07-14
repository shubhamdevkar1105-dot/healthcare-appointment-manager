const { google } = require('googleapis');
const env = require('../config/env');
const logger = require('../config/logger');

function getOAuthClient() {
  const oAuth2Client = new google.auth.OAuth2(
    env.google.clientId,
    env.google.clientSecret,
    env.google.redirectUri
  );
  oAuth2Client.setCredentials({ refresh_token: env.google.refreshToken });
  return oAuth2Client;
}

function isConfigured() {
  return Boolean(
    env.google.clientId && env.google.clientSecret && env.google.refreshToken
  );
}

/**
 * Creates a calendar event for a newly booked appointment.
 * Returns the created event's ID (stored on Appointment.googleEventId) or
 * null if Google Calendar isn't configured / the call fails — booking must
 * never be blocked by a calendar outage.
 */
async function createEvent({ summary, description, startTime, endTime, attendeeEmails }) {
  if (!isConfigured()) {
    logger.warn('Google Calendar not configured — skipping event creation');
    return null;
  }

  try {
    const calendar = google.calendar({ version: 'v3', auth: getOAuthClient() });
    const event = await calendar.events.insert({
      calendarId: env.google.calendarId,
      requestBody: {
        summary,
        description,
        start: { dateTime: startTime.toISOString() },
        end: { dateTime: endTime.toISOString() },
        attendees: attendeeEmails.map((email) => ({ email })),
      },
      sendUpdates: 'all',
    });
    return event.data.id;
  } catch (err) {
    logger.error('Failed to create Google Calendar event', { error: err.message });
    return null;
  }
}

async function updateEvent(eventId, { summary, description, startTime, endTime }) {
  if (!isConfigured() || !eventId) return false;

  try {
    const calendar = google.calendar({ version: 'v3', auth: getOAuthClient() });
    await calendar.events.patch({
      calendarId: env.google.calendarId,
      eventId,
      requestBody: {
        ...(summary && { summary }),
        ...(description && { description }),
        ...(startTime && { start: { dateTime: startTime.toISOString() } }),
        ...(endTime && { end: { dateTime: endTime.toISOString() } }),
      },
      sendUpdates: 'all',
    });
    return true;
  } catch (err) {
    logger.error('Failed to update Google Calendar event', { error: err.message });
    return false;
  }
}

async function deleteEvent(eventId) {
  if (!isConfigured() || !eventId) return false;

  try {
    const calendar = google.calendar({ version: 'v3', auth: getOAuthClient() });
    await calendar.events.delete({ calendarId: env.google.calendarId, eventId, sendUpdates: 'all' });
    return true;
  } catch (err) {
    // Event may already be deleted; log but don't throw so cancellation still succeeds.
    logger.error('Failed to delete Google Calendar event', { error: err.message });
    return false;
  }
}

module.exports = { createEvent, updateEvent, deleteEvent, isConfigured };
