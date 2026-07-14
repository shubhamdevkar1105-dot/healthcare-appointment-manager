const { generateReminderSchedule } = require('../src/utils/medicationScheduler');

describe('generateReminderSchedule', () => {
  it('generates one reminder per day when frequency is 1', () => {
    const reminders = generateReminderSchedule({
      startDate: '2026-08-01',
      durationDays: 3,
      frequencyPerDay: 1,
    });
    expect(reminders).toHaveLength(3);
    reminders.forEach((r) => expect(r.getHours()).toBe(8));
  });

  it('generates frequencyPerDay reminders spread across the waking window', () => {
    const reminders = generateReminderSchedule({
      startDate: '2026-08-01',
      durationDays: 1,
      frequencyPerDay: 3,
    });
    expect(reminders).toHaveLength(3);
    expect(reminders[0].getHours()).toBe(8);
    expect(reminders[2].getHours()).toBe(22);
  });

  it('generates durationDays * frequencyPerDay total reminders', () => {
    const reminders = generateReminderSchedule({
      startDate: '2026-08-01',
      durationDays: 5,
      frequencyPerDay: 2,
    });
    expect(reminders).toHaveLength(10);
  });

  it('spreads reminders across consecutive calendar days', () => {
    const reminders = generateReminderSchedule({
      startDate: '2026-08-01',
      durationDays: 2,
      frequencyPerDay: 1,
    });
    const days = reminders.map((r) => r.getDate());
    expect(new Set(days).size).toBe(2);
  });
});
