/**
 * Generates reminder datetimes for a prescription.
 * Doses are spread evenly across a 14-hour waking window (08:00–22:00)
 * starting from startDate, for durationDays days.
 */
function generateReminderSchedule({ startDate, durationDays, frequencyPerDay }) {
  const WAKE_HOUR = 8;
  const SLEEP_HOUR = 22;
  const windowHours = SLEEP_HOUR - WAKE_HOUR;
  const intervalHours = frequencyPerDay > 1 ? windowHours / (frequencyPerDay - 1) : 0;

  const reminders = [];
  const base = new Date(startDate);
  base.setHours(0, 0, 0, 0);

  for (let day = 0; day < durationDays; day += 1) {
    for (let dose = 0; dose < frequencyPerDay; dose += 1) {
      const hour = frequencyPerDay === 1 ? WAKE_HOUR : WAKE_HOUR + intervalHours * dose;
      const reminderDate = new Date(base);
      reminderDate.setDate(base.getDate() + day);
      reminderDate.setHours(Math.floor(hour), Math.round((hour % 1) * 60), 0, 0);
      reminders.push(reminderDate);
    }
  }

  return reminders;
}

module.exports = { generateReminderSchedule };
