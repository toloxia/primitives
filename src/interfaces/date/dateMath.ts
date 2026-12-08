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

/** One cell of the month matrix. */
export interface CalendarMonthCell {
  /** The date the cell represents (may fall outside the matrix's month). */
  date: CalendarDate;
  /** Whether the date belongs to the matrix's month. */
  inMonth: boolean;
}
