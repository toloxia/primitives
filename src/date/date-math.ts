/**
 * Pure calendar arithmetic for date widgets, hand-rolled integer math on
 * `{ year, month, day }` triples, no date library.
 *
 * The `Date` object remains the public currency of the calendar and
 * date-picker components (consumers pass `new Date(2026, 7, 14)`); this
 * module is the pure engine underneath it. Working on plain integers keeps
 * the arithmetic total and timezone-proof: there is no clock, no zone, and
 * no mutation, so every edge (month lengths, leap years, year boundaries)
 * is one deterministic function call that a test can pin exactly.
 *
 * Conventions, fixed for the whole module:
 *
 * - `month` is `0-11`, JavaScript's own convention (`Date#getMonth`), so
 *   wiring to and from `Date` is mechanical.
 * - `day` is `1-31`.
 * - `dayOfWeek` returns `0-6` with `0` = Sunday, matching
 *   `Date#getDay()`.
 * - The proleptic Gregorian calendar applies for every year, including
 *   before 1970; `daysFromCivil`/`civilFromDays` are the classic
 *   era-based algorithms (Howard Hinnant's `days_from_civil`) and are
 *   exact for any representable integer year.
 */

/**
 * A calendar date as plain integers: `year`, `month` (`0-11`, JavaScript
 * convention), `day` (`1-31`).
 */
export interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

/** Month lengths for a common year, indexed `0-11`. */
const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

/**
 * Whether a year is a leap year in the proleptic Gregorian calendar:
 * divisible by 4, except centuries, except every fourth century.
 */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * The number of days in a month (`0-11`) of a year.
 */
export function daysInMonth(year: number, month: number): number {
  if (month < 0 || month > 11) {
    throw new RangeError(`date-math: month must be 0-11, got ${month}`);
  }
  if (month === 1 && isLeapYear(year)) {
    return 29;
  }
  return MONTH_LENGTHS[month]!;
}

/**
 * Days from 1970-01-01 to the given date (which may be negative), in the
 * proleptic Gregorian calendar. The inverse of {@link civilFromDays}.
 */
export function daysFromCivil(year: number, month: number, day: number): number {
  // The algorithm is stated for 1-based months; JavaScript's are 0-based.
  const m = month + 1;
  const y = m <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400; // [0, 399]
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + day - 1; // [0, 365]
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy; // [0, 146096]
  return era * 146097 + doe - 719468;
}

/**
 * The date a signed day count from 1970-01-01 lands on. The inverse of
 * {@link daysFromCivil}.
 */
export function civilFromDays(days: number): CalendarDate {
  const z = days + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097; // [0, 146096]
  const yoe = Math.floor(
    (doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365,
  ); // [0, 399]
  const y = yoe + era * 400;
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100)); // [0, 365]
  const mp = Math.floor((5 * doy + 2) / 153); // [0, 11]
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1; // [1, 31]
  const m = mp + (mp < 10 ? 3 : -9); // [1, 12]
  return { year: y + (m <= 2 ? 1 : 0), month: m - 1, day: d };
}

/**
 * Day of the week (`0` = Sunday … `6` = Saturday), matching
 * `Date#getDay()`. Pure integer arithmetic, no `Date` is constructed.
 */
export function dayOfWeek(date: CalendarDate): number {
  // 1970-01-01 was a Thursday (4); day counts carry the weekday in mod 7.
  const shifted = (daysFromCivil(date.year, date.month, date.day) + 4) % 7;
  return shifted < 0 ? shifted + 7 : shifted;
}

/**
 * Whether two dates are the same calendar day.
 */
export function isSameDay(a: CalendarDate, b: CalendarDate): boolean {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

/**
 * Orders two dates: negative when `a` precedes `b`, `0` when equal,
 * positive when `a` follows `b`.
 */
export function compareCalendarDates(a: CalendarDate, b: CalendarDate): number {
  return (
    daysFromCivil(a.year, a.month, a.day) - daysFromCivil(b.year, b.month, b.day)
  );
}

/**
 * Adds a signed number of days. Total across every boundary: month ends,
 * year ends, leap days.
 */
export function addDays(date: CalendarDate, delta: number): CalendarDate {
  return civilFromDays(daysFromCivil(date.year, date.month, date.day) + delta);
}

/**
 * Adds a signed number of months, keeping the day-of-month where the target
 * month has it and clamping to the target's last day where it does not
 * (January 31 → February 28/29). Month overflow rolls the year.
 */
export function addMonths(date: CalendarDate, delta: number): CalendarDate {
  const total = date.year * 12 + date.month + delta;
  const year = Math.floor(total / 12);
  const month = ((total % 12) + 12) % 12;
  return { year, month, day: Math.min(date.day, daysInMonth(year, month)) };
}

/**
 * Adds a signed number of years, clamping February 29 to February 28 in
 * non-leap targets.
 */
export function addYears(date: CalendarDate, delta: number): CalendarDate {
  const year = date.year + delta;
  return { year, month: date.month, day: Math.min(date.day, daysInMonth(year, date.month)) };
}

/**
 * The first day of the date's month.
 */
export function startOfMonth(date: CalendarDate): CalendarDate {
  return { year: date.year, month: date.month, day: 1 };
}

/**
 * The first day of the date's week, given the week's first weekday
 * (`0` = Sunday, `1` = Monday).
 */
/** The weekday a week starts on: `0` = Sunday … `6` = Saturday. */
export type WeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export function startOfWeek(date: CalendarDate, weekStartsOn: WeekStart): CalendarDate {
  const offset = (dayOfWeek(date) - weekStartsOn + 7) % 7;
  return offset === 0 ? { ...date } : addDays(date, -offset);
}

/**
 * The last day of the date's week, given the week's first weekday.
 */
export function endOfWeek(date: CalendarDate, weekStartsOn: WeekStart): CalendarDate {
  const offset = (dayOfWeek(date) - weekStartsOn + 7) % 7;
  return offset === 6 ? { ...date } : addDays(date, 6 - offset);
}

/**
 * The ISO 8601 week date of a date: `{ year, week }`, where week 1 is the
 * week containing the year's first Thursday and weeks start on Monday.
 * January 1 can therefore belong to the previous ISO year (e.g. 2023-01-01
 * is 2022-W52), and late December can belong to the next.
 */
export function isoWeekOf(date: CalendarDate): { year: number; week: number } {
  // The Thursday of a date's week fixes both the ISO year and the week
  // count: it is always the first Thursday of its ISO year, so the week
  // number is that Thursday's offset from January 1 in whole weeks plus
  // one. (January 4 is in every year's week 1, but the Thursday can precede
  // it, anchoring on the year's first day keeps the floor exact.)
  const weekday = dayOfWeek(date); // 0 = Sunday
  const isoWeekday = weekday === 0 ? 7 : weekday; // 1 = Monday … 7 = Sunday
  const thursday = addDays(date, 4 - isoWeekday);
  const week =
    Math.floor(
      (daysFromCivil(thursday.year, thursday.month, thursday.day) -
        daysFromCivil(thursday.year, 0, 1)) /
        7,
    ) + 1;
  return { year: thursday.year, week };
}

/** One cell of the month matrix. */
export interface CalendarMonthCell {
  /** The date the cell represents (may fall outside the matrix's month). */
  date: CalendarDate;
  /** Whether the date belongs to the matrix's month. */
  inMonth: boolean;
}

/**
 * The weeks of a month as a matrix of cells: each row is one week starting
 * on `weekStartsOn`, running from the week holding the 1st to the week
 * holding the last day. Out-of-month neighbors fill the row ends (marked
 * `inMonth: false`); rows number 4-6 depending on the month's shape.
 */
export function monthMatrix(
  year: number,
  month: number,
  weekStartsOn: WeekStart = 0,
): CalendarMonthCell[][] {
  const lastDay = daysInMonth(year, month);
  const firstWeek = startOfWeek({ year, month, day: 1 }, weekStartsOn);
  const lastWeek = startOfWeek({ year, month, day: lastDay }, weekStartsOn);
  const firstEpoch = daysFromCivil(firstWeek.year, firstWeek.month, firstWeek.day);
  const lastEpoch = daysFromCivil(lastWeek.year, lastWeek.month, lastWeek.day);
  const weeks: CalendarMonthCell[][] = [];
  // Rows step by whole weeks (not by 7th-of-month days: the 22nd and the
  // 28th can start different weeks), from the week holding the 1st to the
  // week holding the last day.
  for (let rowStart = firstEpoch; rowStart <= lastEpoch; rowStart += 7) {
    const week: CalendarMonthCell[] = [];
    for (let index = 0; index < 7; index += 1) {
      const date = civilFromDays(rowStart + index);
      week.push({ date, inMonth: date.month === month && date.year === year });
    }
    weeks.push(week);
  }
  return weeks;
}

/**
 * Formats a date as `YYYY-MM-DD` (zero-padded, years signed per
 * `String(year)`, years past 9999 grow past ten characters rather than
 * truncating).
 */
export function toISODate(date: CalendarDate): string {
  const month = `${date.month + 1}`.padStart(2, '0');
  const day = `${date.day}`.padStart(2, '0');
  return `${date.year}-${month}-${day}`;
}

/**
 * Parses strict `YYYY-MM-DD` into a date, or `null` when the text is not a
 * real calendar date (`2026-02-30` and `2023-02-29` fail; `2024-02-29`
 * parses). Rejects partial and padded-oddly forms so a committed value can
 * never come from a lenient read.
 */
export function parseISODate(text: string): CalendarDate | null {
  const match = /^(-?\d{4,})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (match === null) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (month < 0 || month > 11 || day < 1 || day > daysInMonth(year, month)) {
    return null;
  }
  return { year, month, day };
}

/**
 * Reads a `Date`'s local calendar fields into a {@link CalendarDate}.
 */
export function toCalendarDate(date: Date): CalendarDate {
  return { year: date.getFullYear(), month: date.getMonth(), day: date.getDate() };
}

/**
 * Builds a `Date` at local midnight, the canonical round-trip form for
 * {@link toCalendarDate}.
 */
export function toLocalDate(date: CalendarDate): Date {
  return new Date(date.year, date.month, date.day);
}
