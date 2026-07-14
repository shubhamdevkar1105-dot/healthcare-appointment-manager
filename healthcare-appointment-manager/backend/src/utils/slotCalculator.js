const DAY_NAMES = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

function timeStringToMinutes(time) {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Given a doctor's working hours for a weekday, their slot duration, the
 * appointments already booked that day, and any leave day, returns a list
 * of available slot start times (as Date objects) for the requested date.
 */
function calculateAvailableSlots({ date, workingHours, slotDurationMinutes, bookedAppointments, isOnLeave }) {
  if (isOnLeave) return [];

  const dayName = DAY_NAMES[new Date(date).getDay()];
  const dayHours = workingHours.find((wh) => wh.dayOfWeek === dayName);
  if (!dayHours) return [];

  const startMinutes = timeStringToMinutes(dayHours.startTime);
  const endMinutes = timeStringToMinutes(dayHours.endTime);

  const bookedStartTimes = new Set(
    bookedAppointments.map((a) => new Date(a.scheduledAt).getTime())
  );

  const slots = [];
  const baseDate = new Date(date);
  baseDate.setHours(0, 0, 0, 0);

  for (let m = startMinutes; m + slotDurationMinutes <= endMinutes; m += slotDurationMinutes) {
    const slotStart = new Date(baseDate);
    slotStart.setMinutes(m);

    // Skip slots already in the past (only relevant when date === today).
    if (slotStart.getTime() < Date.now()) continue;

    if (!bookedStartTimes.has(slotStart.getTime())) {
      slots.push(slotStart);
    }
  }

  return slots;
}

module.exports = { calculateAvailableSlots, DAY_NAMES };
