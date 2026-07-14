const logger = require('../config/logger');
const ApiError = require('../utils/ApiError');
const { sendError } = require('../utils/apiResponse');
const env = require('../config/env');

/**
 * Converts Prisma known errors into ApiError instances with sensible
 * HTTP status codes, so callers never see raw Prisma error codes.
 */
function normalizePrismaError(err) {
  if (err.code === 'P2002') {
    return ApiError.conflict(`Duplicate value for field(s): ${err.meta?.target}`);
  }
  if (err.code === 'P2025') {
    return ApiError.notFound('Requested record does not exist');
  }
  if (err.code === 'P2003') {
    return ApiError.badRequest('Invalid reference to related record');
  }
  return null;
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let error = err;

  if (err.code && err.code.startsWith('P')) {
    error = normalizePrismaError(err) || error;
  }

  if (!(error instanceof ApiError)) {
    logger.error('Unhandled error', { message: err.message, stack: err.stack });
    error = ApiError.internal(env.nodeEnv === 'production' ? 'Something went wrong' : err.message);
  } else {
    logger.warn('Handled API error', { message: error.message, statusCode: error.statusCode });
  }

  return sendError(res, error.statusCode, error.message, error.details);
}

module.exports = errorHandler;
