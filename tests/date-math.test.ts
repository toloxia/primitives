import { describe, expect, it } from 'vitest';

import {
  addDays,
  addMonths,
  addYears,
  civilFromDays,
  compareCalendarDates,
  dayOfWeek,
  daysFromCivil,
  daysInMonth,
  endOfWeek,
  isLeapYear,
  isSameDay,
  isoWeekOf,
  monthMatrix,
  parseISODate,
  startOfMonth,
  startOfWeek,
  toISODate,
  toLocalDate,
  type CalendarDate,
} from '@primitives';

/** `new Date`-free helper for writing cases as literals. */
function date(year: number, month: number, day: number): CalendarDate {
  return { year, month, day };
}

describe('date-math: month lengths and leap years', () => {
  it('knows every common-year month length', () => {
    const expected = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    expected.forEach((length, month) => {
      expect(daysInMonth(2023, month), `month ${month}`).toBe(length);
    });
  });

  it('knows the leap rules: 4, except centuries, except every fourth century', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2023)).toBe(false);
    expect(isLeapYear(2000)).toBe(true); // divisible by 400
    expect(isLeapYear(1900)).toBe(false); // century, not divisible by 400
    expect(isLeapYear(1600)).toBe(true);
    expect(daysInMonth(2024, 1)).toBe(29);
    expect(daysInMonth(2023, 1)).toBe(28);
    expect(daysInMonth(1900, 1)).toBe(28);
    expect(daysInMonth(2000, 1)).toBe(29);
  });

  it('rejects out-of-range months', () => {
    expect(() => daysInMonth(2026, 12)).toThrow(RangeError);
    expect(() => daysInMonth(2026, -1)).toThrow(RangeError);
  });
});

describe('date-math: civil day arithmetic', () => {
  it('round-trips daysFromCivil and civilFromDays across the epoch', () => {
    for (const probe of [
      date(1970, 0, 1),
      date(1969, 11, 31),
      date(2000, 1, 29),
      date(1900, 1, 28),
      date(2026, 8, 10),
      date(1, 0, 1),
    ]) {
      const days = daysFromCivil(probe.year, probe.month, probe.day);
      expect(civilFromDays(days), `${JSON.stringify(probe)} @ ${days}`).toEqual(probe);
    }
    expect(daysFromCivil(1970, 0, 1)).toBe(0);
    expect(daysFromCivil(1969, 11, 31)).toBe(-1);
    // Gregorian reform boundary: 1582-10-15 follows 1582-10-04 in the
    // proleptic calendar only by continuity (no gap here by definition).
    expect(daysFromCivil(1582, 9, 15) - daysFromCivil(1582, 9, 4)).toBe(11);
  });

  it('computes weekdays matching Date#getDay across 24 years of days', () => {
    // Cross-check the pure arithmetic against the platform clock-free
    // constructor, one day at a time over two full leap cycles.
    let probe = date(2000, 0, 1);
    const end = date(2024, 0, 1);
    let count = 0;
    while (compareCalendarDates(probe, end) < 0) {
      const native = new Date(probe.year, probe.month, probe.day).getDay();
      expect(dayOfWeek(probe), `${JSON.stringify(probe)}`).toBe(native);
      probe = addDays(probe, 1);
      count += 1;
    }
    expect(count).toBe(8766); // 24 years incl. 6 leap days
  });

  it('adds days across month, year, and leap boundaries', () => {
    expect(addDays(date(2026, 7, 31), 1)).toEqual(date(2026, 8, 1)); // month end
    expect(addDays(date(2026, 11, 31), 1)).toEqual(date(2027, 0, 1)); // year end
    expect(addDays(date(2024, 1, 28), 1)).toEqual(date(2024, 1, 29)); // leap day
    expect(addDays(date(2023, 1, 28), 1)).toEqual(date(2023, 2, 1)); // common year
    expect(addDays(date(2024, 2, 1), -1)).toEqual(date(2024, 1, 29)); // back over the leap day
    expect(addDays(date(2026, 0, 1), -1)).toEqual(date(2025, 11, 31)); // year start
    expect(addDays(date(2026, 7, 14), 0)).toEqual(date(2026, 7, 14));
  });

  it('orders and compares dates', () => {
    expect(compareCalendarDates(date(2026, 0, 1), date(2026, 0, 2))).toBeLessThan(0);
    expect(compareCalendarDates(date(2027, 0, 1), date(2026, 11, 31))).toBeGreaterThan(0);
    expect(compareCalendarDates(date(2026, 2, 1), date(2026, 2, 1))).toBe(0);
    expect(isSameDay(date(2026, 7, 14), date(2026, 7, 14))).toBe(true);
    expect(isSameDay(date(2026, 7, 14), date(2026, 7, 15))).toBe(false);
  });
});

describe('date-math: month and year steps', () => {
  it('steps months and rolls years in both directions', () => {
    expect(addMonths(date(2026, 7, 14), 1)).toEqual(date(2026, 8, 14));
    expect(addMonths(date(2026, 0, 14), -1)).toEqual(date(2025, 11, 14));
    expect(addMonths(date(2026, 11, 14), 1)).toEqual(date(2027, 0, 14));
    expect(addMonths(date(2026, 0, 14), 12)).toEqual(date(2027, 0, 14));
  });

  it('clamps the day when the target month is shorter', () => {
    expect(addMonths(date(2026, 0, 31), 1)).toEqual(date(2026, 1, 28)); // Jan 31 → Feb 28
    expect(addMonths(date(2024, 0, 31), 1)).toEqual(date(2024, 1, 29)); // leap target keeps 29
    expect(addMonths(date(2026, 2, 31), -1)).toEqual(date(2026, 1, 28)); // Mar 31 → Feb 28
    expect(addMonths(date(2026, 4, 31), 2)).toEqual(date(2026, 6, 31)); // May 31 → Jul 31 keeps the day
  });

  it('steps years and clamps February 29', () => {
    expect(addYears(date(2026, 7, 14), 1)).toEqual(date(2027, 7, 14));
    expect(addYears(date(2024, 1, 29), 1)).toEqual(date(2025, 1, 28));
    expect(addYears(date(2024, 1, 29), -1)).toEqual(date(2023, 1, 28));
    expect(addYears(date(2024, 1, 29), 4)).toEqual(date(2028, 1, 29));
    expect(addYears(date(2026, 7, 14), -100)).toEqual(date(1926, 7, 14));
  });
});

describe('date-math: week edges', () => {
  it('finds the week start and end under both week conventions', () => {
    // 2026-09-10 is a Thursday.
    expect(startOfWeek(date(2026, 8, 10), 0)).toEqual(date(2026, 8, 6)); // Sunday
    expect(endOfWeek(date(2026, 8, 10), 0)).toEqual(date(2026, 8, 12)); // Saturday
    expect(startOfWeek(date(2026, 8, 10), 1)).toEqual(date(2026, 8, 7)); // Monday
    expect(endOfWeek(date(2026, 8, 10), 1)).toEqual(date(2026, 8, 13)); // Sunday
    // A Sunday is its own week start under convention 0.
    expect(startOfWeek(date(2026, 8, 6), 0)).toEqual(date(2026, 8, 6));
    // A Monday is its own week start under convention 1.
    expect(startOfWeek(date(2026, 8, 7), 1)).toEqual(date(2026, 8, 7));
    // Week edges can cross the month boundary.
    expect(startOfWeek(date(2026, 8, 1), 0)).toEqual(date(2026, 7, 30)); // Tuesday back to Sunday
    expect(endOfWeek(date(2026, 7, 31), 1)).toEqual(date(2026, 8, 6)); // Monday forward to Sunday
  });

  it('finds the month start', () => {
    expect(startOfMonth(date(2026, 7, 29))).toEqual(date(2026, 7, 1));
  });
});

describe('date-math: ISO week', () => {
  it('numbers regular weeks', () => {
    expect(isoWeekOf(date(2026, 8, 10))).toEqual({ year: 2026, week: 37 });
    expect(isoWeekOf(date(2026, 0, 4))).toEqual({ year: 2026, week: 1 }); // first Sunday
    expect(isoWeekOf(date(2026, 0, 1))).toEqual({ year: 2026, week: 1 }); // Thursday
    expect(isoWeekOf(date(2026, 0, 5))).toEqual({ year: 2026, week: 2 }); // Monday starts W02
  });

  it('assigns year-edge weeks to the ISO year that owns them', () => {
    // 2023-01-01 was a Sunday: its week (2022-12-26…) belongs to 2022-W52.
    expect(isoWeekOf(date(2023, 0, 1))).toEqual({ year: 2022, week: 52 });
    // 2024-12-30 was a Monday: its week owns 2025-W01 (Jan 4 is in it).
    expect(isoWeekOf(date(2024, 11, 30))).toEqual({ year: 2025, week: 1 });
    expect(isoWeekOf(date(2024, 11, 29))).toEqual({ year: 2024, week: 52 }); // Sunday
    // A 53-week ISO year: 2026-01-01 is a Thursday, so 2026 runs to W53,
    // the year's last Monday (Dec 28) and New Year's Eve both sit in it,
    // and 2027's Friday new year belongs to 2026 too.
    expect(isoWeekOf(date(2026, 11, 28))).toEqual({ year: 2026, week: 53 });
    expect(isoWeekOf(date(2026, 11, 31))).toEqual({ year: 2026, week: 53 });
    expect(isoWeekOf(date(2027, 0, 1))).toEqual({ year: 2026, week: 53 });
    expect(isoWeekOf(date(2027, 0, 4))).toEqual({ year: 2027, week: 1 }); // Monday
  });

  it('agrees with the January-4 rule over a whole year', () => {
    // Every week of 2026: the Thursday of each week must satisfy
    // isoWeekOf(Thursday) === that week, and Jan 4 must be week 1.
    let thursday = date(2026, 0, 1); // 2026-01-01 is a Thursday
    for (let week = 1; week <= 53; week += 1) {
      expect(isoWeekOf(thursday)).toEqual({ year: 2026, week });
      thursday = addDays(thursday, 7);
    }
    // The 54th Thursday already belongs to 2027.
    expect(isoWeekOf(thursday)).toEqual({ year: 2027, week: 1 });
  });
});

describe('date-math: month matrix', () => {
  it('lays out September 2026 (starts Tuesday, 30 days, Sunday weeks)', () => {
    const weeks = monthMatrix(2026, 8, 0);
    expect(weeks).toHaveLength(5);
    // First row starts on the Sunday before the 1st (Aug 30, a Sunday).
    expect(weeks[0]!.map(cell => toISODate(cell.date))).toEqual([
      '2026-08-30',
      '2026-08-31',
      '2026-09-01',
      '2026-09-02',
      '2026-09-03',
      '2026-09-04',
      '2026-09-05',
    ]);
    expect(weeks[0]!.map(cell => cell.inMonth)).toEqual([
      false,
      false,
      true,
      true,
      true,
      true,
      true,
    ]);
    // Last row ends on the Saturday after the 30th (Oct 3).
    expect(weeks[4]!.map(cell => toISODate(cell.date)).slice(-3)).toEqual([
      '2026-10-01',
      '2026-10-02',
      '2026-10-03',
    ]);
  });

  it('lays out August 2026 (starts Saturday, 31 days) with a sixth week', () => {
    const weeks = monthMatrix(2026, 7, 0);
    expect(weeks).toHaveLength(6);
    expect(weeks[0]![0]!.date).toEqual(date(2026, 6, 26)); // Sunday before Aug 1
    expect(weeks[5]![6]!.date).toEqual(date(2026, 8, 5)); // Saturday after Aug 31
  });

  it('lays out the February that needs no out-of-month cells (2021, Monday start)', () => {
    // Feb 2021 starts on a Monday and has exactly 28 days, the Sunday-week
    // matrix still borrows Jan 31 but must not lose the last week (the 28th
    // is a Sunday starting its own row).
    const weeks = monthMatrix(2021, 1, 0);
    expect(weeks).toHaveLength(5);
    const inMonthDays = weeks.flat().filter(cell => cell.inMonth).map(cell => cell.date.day);
    expect(inMonthDays).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28]);
  });

  it('prints a four-week month under the Monday convention', () => {
    // February 2021 starts on a Monday: with Monday weeks the matrix is
    // exactly four rows and every cell is in-month.
    const weeks = monthMatrix(2021, 1, 1);
    expect(weeks).toHaveLength(4);
    expect(weeks.flat().every(cell => cell.inMonth)).toBe(true);
    expect(weeks[0]![0]!.date).toEqual(date(2021, 1, 1));
    expect(weeks[3]![6]!.date).toEqual(date(2021, 1, 28));
  });

  it('covers every month of a year exactly once under both conventions', () => {
    for (const weekStartsOn of [0, 1] as const) {
      for (let month = 0; month < 12; month += 1) {
        const weeks = monthMatrix(2027, month, weekStartsOn);
        expect(weeks.length, `2027-${month} weeks`).toBeGreaterThanOrEqual(4);
        expect(weeks.length).toBeLessThanOrEqual(6);
        for (const week of weeks) {
          expect(week).toHaveLength(7);
          // Rows are consecutive weeks of the same convention.
          const starts = week.map(cell => daysFromCivil(cell.date.year, cell.date.month, cell.date.day));
          starts.forEach((epoch, index) => {
            if (index > 0) {
              expect(epoch - starts[index - 1]!).toBe(1);
            }
          });
        }
        const inMonth = weeks.flat().filter(cell => cell.inMonth);
        expect(inMonth.map(cell => cell.date.day), `2027-${month} days`).toEqual(
          Array.from({ length: daysInMonth(2027, month) }, (_, index) => index + 1),
        );
      }
    }
  });

  it('renders every month shape for a 28-year span without losing a day', () => {
    for (let year = 2000; year <= 2027; year += 1) {
      for (let month = 0; month < 12; month += 1) {
        const cells = monthMatrix(year, month, 0).flat();
        const counted = cells.filter(cell => cell.inMonth).length;
        expect(counted, `${year}-${month}`).toBe(daysInMonth(year, month));
        // No duplicate dates in a month's matrix.
        const keys = new Set(cells.filter(c => c.inMonth).map(c => toISODate(c.date)));
        expect(keys.size, `${year}-${month}`).toBe(daysInMonth(year, month));
      }
    }
  });
});

describe('date-math: ISO text form', () => {
  it('formats zero-padded dates', () => {
    expect(toISODate(date(2026, 0, 5))).toBe('2026-01-05');
    expect(toISODate(date(2026, 11, 31))).toBe('2026-12-31');
    expect(toISODate(date(2024, 1, 29))).toBe('2024-02-29');
  });

  it('parses strict forms and rejects everything else', () => {
    expect(parseISODate('2026-08-14')).toEqual(date(2026, 7, 14));
    expect(parseISODate(' 2026-08-14 ')).toEqual(date(2026, 7, 14)); // trimmed
    expect(parseISODate('2024-02-29')).toEqual(date(2024, 1, 29)); // real leap day
    expect(parseISODate('2023-02-29')).toBeNull(); // phantom leap day
    expect(parseISODate('2026-02-30')).toBeNull(); // phantom month day
    expect(parseISODate('2026-13-01')).toBeNull(); // month 13
    expect(parseISODate('2026-00-01')).toBeNull(); // month 0
    expect(parseISODate('2026-08-00')).toBeNull(); // day 0
    expect(parseISODate('2026-8-14')).toBeNull(); // unpadded
    expect(parseISODate('26-08-14')).toBeNull(); // two-digit year
    expect(parseISODate('2026/08/14')).toBeNull(); // wrong separator
    expect(parseISODate('')).toBeNull();
    expect(parseISODate('20260814')).toBeNull();
  });

  it('round-trips with the Date conversions', () => {
    const original = date(2026, 7, 14);
    const asDate = toLocalDate(original);
    expect(asDate.getFullYear()).toBe(2026);
    expect(asDate.getMonth()).toBe(7);
    expect(asDate.getDate()).toBe(14);
    expect(asDate.getHours()).toBe(0); // local midnight, no UTC drift
    expect(toISODate(original)).toBe('2026-08-14');
  });
});
