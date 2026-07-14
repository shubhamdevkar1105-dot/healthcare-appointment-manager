const { calculateAvailableSlots } = require('../src/utils/slotCalculator');

describe('calculateAvailableSlots', () => {
  // Use a fixed future Monday so "past slot" filtering never interferes with results.
  const futureMonday = (() => {
    const d = new Date();
    d.setDate(d.getDate() + ((1 + 7 - d.getDay()) % 7 || 7)); // next Monday
    d.setHours(0, 0, 0, 0);
    return d;
  })();

  const workingHours = [{ dayOfWeek: 'MONDAY', startTime: '09:00', endTime: '11:00' }];

  it('returns empty array when doctor has no working hours for that day', () => {
    const slots = calculateAvailableSlots({
      date: futureMonday,
      workingHours: [{ dayOfWeek: 'TUESDAY', startTime: '09:00', endTime: '11:00' }],
      slotDurationMinutes: 30,
      bookedAppointments: [],
      isOnLeave: false,
    });
    expect(slots).toEqual([]);
  });

  it('returns empty array when doctor is on leave', () => {
    const slots = calculateAvailableSlots({
      date: futureMonday,
      workingHours,
      slotDurationMinutes: 30,
      bookedAppointments: [],
      isOnLeave: true,
    });
    expect(slots).toEqual([]);
  });

  it('generates correctly spaced slots for a 2-hour window with 30-minute slots', () => {
    const slots = calculateAvailableSlots({
      date: futureMonday,
      workingHours,
      slotDurationMinutes: 30,
      bookedAppointments: [],
      isOnLeave: false,
    });
    // 09:00, 09:30, 10:00, 10:30 = 4 slots
    expect(slots).toHaveLength(4);
    expect(slots[0].getHours()).toBe(9);
    expect(slots[0].getMinutes()).toBe(0);
    expect(slots[3].getHours()).toBe(10);
    expect(slots[3].getMinutes()).toBe(30);
  });

  it('excludes already-booked slots (prevents double booking)', () => {
    const bookedTime = new Date(futureMonday);
    bookedTime.setHours(9, 30, 0, 0);

    const slots = calculateAvailableSlots({
      date: futureMonday,
      workingHours,
      slotDurationMinutes: 30,
      bookedAppointments: [{ scheduledAt: bookedTime }],
      isOnLeave: false,
    });

    expect(slots).toHaveLength(3);
    expect(slots.some((s) => s.getTime() === bookedTime.getTime())).toBe(false);
  });

  it('does not generate a slot that would run past the end of working hours', () => {
    const slots = calculateAvailableSlots({
      date: futureMonday,
      workingHours: [{ dayOfWeek: 'MONDAY', startTime: '09:00', endTime: '10:15' }],
      slotDurationMinutes: 30,
      bookedAppointments: [],
      isOnLeave: false,
    });
    // Only 09:00 and 09:30 fit; 10:00 slot would end at 10:30, past 10:15.
    expect(slots).toHaveLength(2);
  });
});
