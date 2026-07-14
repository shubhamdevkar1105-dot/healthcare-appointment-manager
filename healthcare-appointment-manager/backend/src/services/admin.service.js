const bcrypt = require('bcrypt');
const prisma = require('../config/db');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

async function createDoctor(data) {
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(data.password, env.bcrypt.saltRounds);

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash,
        phone: data.phone,
        role: 'DOCTOR',
      },
    });

    const doctor = await tx.doctor.create({
      data: {
        userId: user.id,
        specialization: data.specialization,
        bio: data.bio,
        slotDurationMinutes: data.slotDurationMinutes || 30,
      },
      include: { user: { select: { id: true, name: true, email: true, phone: true } } },
    });

    return doctor;
  });
}

async function listDoctors() {
  return prisma.doctor.findMany({
    include: {
      user: { select: { id: true, name: true, email: true, phone: true, isActive: true } },
      workingHours: true,
    },
    orderBy: { createdAt: 'desc' },
  });
}

async function getDoctorById(doctorId) {
  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true, isActive: true } },
      workingHours: true,
      leaves: { orderBy: { date: 'asc' } },
    },
  });
  if (!doctor) throw ApiError.notFound('Doctor not found');
  return doctor;
}

async function updateDoctor(doctorId, data) {
  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId } });
  if (!doctor) throw ApiError.notFound('Doctor not found');

  return prisma.$transaction(async (tx) => {
    if (data.name || data.phone || data.isActive !== undefined) {
      await tx.user.update({
        where: { id: doctor.userId },
        data: {
          ...(data.name && { name: data.name }),
          ...(data.phone && { phone: data.phone }),
          ...(data.isActive !== undefined && { isActive: data.isActive }),
        },
      });
    }

    return tx.doctor.update({
      where: { id: doctorId },
      data: {
        ...(data.specialization && { specialization: data.specialization }),
        ...(data.bio !== undefined && { bio: data.bio }),
        ...(data.slotDurationMinutes && { slotDurationMinutes: data.slotDurationMinutes }),
      },
      include: { user: { select: { id: true, name: true, email: true, phone: true } } },
    });
  });
}

/**
 * Soft-delete: deactivates the doctor's user account rather than hard-deleting,
 * preserving historical appointment/consultation records for audit purposes.
 */
async function deleteDoctor(doctorId) {
  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId } });
  if (!doctor) throw ApiError.notFound('Doctor not found');

  await prisma.user.update({ where: { id: doctor.userId }, data: { isActive: false } });
  return { deactivated: true };
}

async function setWorkingHours(doctorId, workingHours) {
  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId } });
  if (!doctor) throw ApiError.notFound('Doctor not found');

  for (const wh of workingHours) {
    if (wh.startTime >= wh.endTime) {
      throw ApiError.badRequest(`Start time must be before end time for ${wh.dayOfWeek}`);
    }
  }

  return prisma.$transaction(async (tx) => {
    await tx.doctorWorkingHour.deleteMany({ where: { doctorId } });
    await tx.doctorWorkingHour.createMany({
      data: workingHours.map((wh) => ({ ...wh, doctorId })),
    });
    return tx.doctorWorkingHour.findMany({ where: { doctorId } });
  });
}

/**
 * Marks a doctor as on-leave for a date. Any existing appointments on that
 * date are handled by appointment.service (cancelled + patients notified).
 */
async function setDoctorLeave(doctorId, date, reason) {
  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId } });
  if (!doctor) throw ApiError.notFound('Doctor not found');

  const leave = await prisma.doctorLeave.upsert({
    where: { doctorId_date: { doctorId, date: new Date(date) } },
    update: { reason },
    create: { doctorId, date: new Date(date), reason },
  });

  // Lazy require to avoid circular dependency between admin/appointment services.
  const { handleDoctorLeave } = require('./appointment.service');
  const affected = await handleDoctorLeave(doctorId, new Date(date));

  return { leave, affectedAppointments: affected.length };
}

async function removeDoctorLeave(doctorId, leaveId) {
  const leave = await prisma.doctorLeave.findUnique({ where: { id: leaveId } });
  if (!leave || leave.doctorId !== doctorId) {
    throw ApiError.notFound('Leave record not found');
  }
  await prisma.doctorLeave.delete({ where: { id: leaveId } });
  return { removed: true };
}

module.exports = {
  createDoctor,
  listDoctors,
  getDoctorById,
  updateDoctor,
  deleteDoctor,
  setWorkingHours,
  setDoctorLeave,
  removeDoctorLeave,
};
