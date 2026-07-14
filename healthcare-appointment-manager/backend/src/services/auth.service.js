const bcrypt = require('bcrypt');
const prisma = require('../config/db');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/jwt');

function buildTokens(user) {
  const payload = { sub: user.id, role: user.role };
  return {
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  };
}

function sanitizeUser(user) {
  const { passwordHash, ...safe } = user;
  return safe;
}

/**
 * Public self-registration is for Patients only. Creates the User + Patient
 * profile atomically so we never end up with an orphaned auth record.
 */
async function registerPatient(data) {
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(data.password, env.bcrypt.saltRounds);

  const user = await prisma.$transaction(async (tx) => {
    const createdUser = await tx.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash,
        phone: data.phone,
        role: 'PATIENT',
      },
    });

    await tx.patient.create({
      data: {
        userId: createdUser.id,
        dateOfBirth: data.dateOfBirth,
        gender: data.gender,
        address: data.address,
      },
    });

    return createdUser;
  });

  const tokens = buildTokens(user);
  return { user: sanitizeUser(user), ...tokens };
}

async function login(email, password) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isActive) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const tokens = buildTokens(user);
  return { user: sanitizeUser(user), ...tokens };
}

async function refresh(refreshToken) {
  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch (err) {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  const user = await prisma.user.findUnique({ where: { id: decoded.sub } });
  if (!user || !user.isActive) {
    throw ApiError.unauthorized('User no longer has access');
  }

  return buildTokens(user);
}

async function changePassword(userId, currentPassword, newPassword) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw ApiError.notFound('User not found');
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw ApiError.badRequest('Current password is incorrect');
  }

  const passwordHash = await bcrypt.hash(newPassword, env.bcrypt.saltRounds);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
}

async function getProfile(userId, role) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      doctor: role === 'DOCTOR',
      patient: role === 'PATIENT',
    },
  });
  if (!user) throw ApiError.notFound('User not found');
  return sanitizeUser(user);
}

module.exports = { registerPatient, login, refresh, changePassword, getProfile, sanitizeUser };
