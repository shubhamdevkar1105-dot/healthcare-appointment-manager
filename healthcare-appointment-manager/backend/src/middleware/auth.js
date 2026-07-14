const ApiError = require('../utils/ApiError');
const { verifyAccessToken } = require('../utils/jwt');
const prisma = require('../config/db');

/**
 * Verifies the Bearer JWT and attaches the authenticated user to req.user.
 * Re-checks isActive against the DB so a deactivated/deleted user is
 * rejected immediately even if their token hasn't expired yet.
 */
async function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(ApiError.unauthorized('Missing or malformed Authorization header'));
  }

  const token = header.split(' ')[1];

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    return next(ApiError.unauthorized('Invalid or expired token'));
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.sub },
    select: { id: true, email: true, role: true, name: true, isActive: true },
  });

  if (!user || !user.isActive) {
    return next(ApiError.unauthorized('User no longer has access'));
  }

  req.user = user;
  return next();
}

/**
 * Restricts a route to one or more roles. Must run after `authenticate`.
 * Usage: router.get('/x', authenticate, authorize('ADMIN', 'DOCTOR'), handler)
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized('Authentication required'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(ApiError.forbidden('You do not have permission to perform this action'));
    }
    return next();
  };
}

module.exports = { authenticate, authorize };
