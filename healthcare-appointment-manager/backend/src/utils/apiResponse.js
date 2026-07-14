/**
 * Ensures every endpoint in the app returns a consistent JSON envelope.
 */
function sendSuccess(res, statusCode, message, data = null, meta = null) {
  const body = { success: true, message };
  if (data !== null) body.data = data;
  if (meta !== null) body.meta = meta;
  return res.status(statusCode).json(body);
}

function sendError(res, statusCode, message, details = null) {
  const body = { success: false, message };
  if (details !== null) body.details = details;
  return res.status(statusCode).json(body);
}

module.exports = { sendSuccess, sendError };
