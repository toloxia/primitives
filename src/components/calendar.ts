import { queryIncludingRoot } from '../internal/query.ts';

/**
 * Calendar: unstyled month-grid behavior over `[role="grid"]` markup,
 * powered by the package's pure date math.
 *
 * Markup contract:
 *
 * ```html
 * <tlx-calendar data-value="2026-10-03">
 *   <div class="head">
 *     <tlx-calendar-prev aria-label="Previous month">‹</tlx-calendar-prev>
 *     <tlx-calendar-month-label>October 2026</tlx-calendar-month-label>
 *     <tlx-calendar-next aria-label="Next month">›</tlx-calendar-next>
 *   </div>
 *   <tlx-calendar-grid><thead><tr><th>M</th>…</tr></thead></tlx-calendar-grid>
 * </tlx-calendar>
 * ```
 *
 * `renderMonth` rebuilds the grid body (the author keeps the weekday header
 * row), `data-tlx-prev`/`data-tlx-next` walk months, click and arrows select
 * (`aria-selected` on the focused gridcell, which is the roving tab stop),
 * and the root's `data-value` mirrors the selection as ISO text. Cells
 * outside the shown month get `data-tlx-outside` so CSS can gray them.
 */

import {
  addDays,
  addMonths,
  dayOfWeek,
  daysInMonth,
  monthMatrix,
  parseISODate,
  toCalendarDate,
  toISODate,
  type CalendarDate,
} from '../date/dateMath.ts';
import type { CalendarParts } from '../interfaces/components/calendar.ts';

/** The Monday-based week the package standardizes on. */
const WEEK_STARTS_ON = 1;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const calendarParts = new WeakMap<HTMLElement, CalendarParts>();
let calendarSequence = 0;

/** Rebuild `[data-tlx-grid]`'s body rows for the current month. */
export function renderMonth(parts: CalendarParts): void {
  // CalendarDate months are 0-based across this package.
  parts.label.textContent = `${MONTH_NAMES[parts.month.month]} ${parts.month.year}`;

  const matrix = monthMatrix(parts.month.year, parts.month.month, WEEK_STARTS_ON);
  const tbody = document.createElement('tbody');
  for (const week of matrix) {
    const row = document.createElement('tr');
    // The grid role does not make tr rows implicit; ARIA grids need the
    // row roles spelled out for assistive tech to read the structure.
    row.setAttribute('role', 'row');
    for (const cell of week) {
      const td = document.createElement('td');
      td.setAttribute('role', 'gridcell');
      td.dataset.tlxDate = toISODate(cell.date);
      if (!cell.inMonth) td.setAttribute('data-tlx-outside', '');
      td.setAttribute('tabindex', '-1');
      td.textContent = String(cell.date.day);
      row.append(td);
    }
    tbody.append(row);
  }
  for (const existing of Array.from(parts.grid.querySelectorAll('tbody'))) existing.remove();
  parts.grid.append(tbody);
  markSelected(parts);
}

function markSelected(parts: CalendarParts): void {
  const value = parts.root.dataset.value ?? '';
  let selectedInGrid = false;
  for (const cell of parts.grid.querySelectorAll<HTMLElement>('[data-tlx-date]')) {
    const selected = cell.dataset.tlxDate === value;
    if (selected) selectedInGrid = true;
    cell.setAttribute('aria-selected', selected ? 'true' : 'false');
    cell.setAttribute('tabindex', selected ? '0' : '-1');
  }
  // The grid needs a tab stop even when the selected date is in another
  // month (the reader walked prev/next): the first in-month day takes it.
  if (!selectedInGrid) {
    const first = parts.grid.querySelector<HTMLElement>('[data-tlx-date]:not([data-tlx-outside])');
    first?.setAttribute('tabindex', '0');
  }
}

function commit(
  parts: CalendarParts,
  date: CalendarDate,
  source: 'navigate' | 'commit' = 'navigate',
): void {
  parts.root.dataset.value = toISODate(date);
  if (date.month !== parts.month.month || date.year !== parts.month.year) {
    parts.month = date;
    renderMonth(parts);
  } else {
    markSelected(parts);
  }
  parts.root.dispatchEvent(
    new CustomEvent('tlx:change', {
      bubbles: true,
      detail: { value: toISODate(date), source },
    }),
  );
}

export function createCalendar(root: HTMLElement): CalendarParts {
  const existing = calendarParts.get(root);
  if (existing !== undefined) return existing;

  const grid = root.querySelector<HTMLElement>('[data-tlx-grid]');
  const label = root.querySelector<HTMLElement>('[data-tlx-month-label]');
  if (grid === null || label === null) {
    throw new TypeError('data-tlx-calendar needs [data-tlx-grid] and [data-tlx-month-label]');
  }

  const parts: CalendarParts = {
    root,
    grid,
    label,
    month: parseISODate(root.dataset.value ?? '') ?? toCalendarDate(new Date()),
  };
  calendarParts.set(root, parts);

  // Month walks announce through the label; the region is cheap and
  // harmless when consumers replace the label with their own live element.
  label.setAttribute('aria-live', 'polite');
  label.setAttribute('aria-atomic', 'true');
  if (label.id === '') label.id = `tlx-calendar-label-${++calendarSequence}`;
  if (!grid.hasAttribute('aria-label') && !grid.hasAttribute('aria-labelledby')) {
    grid.setAttribute('aria-labelledby', label.id);
  }

  renderMonth(parts);

  root.querySelector('[data-tlx-prev]')?.addEventListener('click', () => {
    parts.month = addMonths(parts.month, -1);
    renderMonth(parts);
  });
  root.querySelector('[data-tlx-next]')?.addEventListener('click', () => {
    parts.month = addMonths(parts.month, 1);
    renderMonth(parts);
  });

  grid.addEventListener('click', event => {
    const cell = (event.target as Element | null)?.closest<HTMLElement>('[data-tlx-date]');
    if (cell?.dataset.tlxDate !== undefined) {
      commit(parts, parseISODate(cell.dataset.tlxDate) ?? parts.month, 'commit');
    }
  });

  grid.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const rtl = getComputedStyle(grid).direction === 'rtl';
    const target =
      event.target instanceof Element ? event.target.closest<HTMLElement>('[data-tlx-date]') : null;
    const current = parseISODate(
      target !== null && grid.contains(target) ? (target.dataset.tlxDate ?? '') : '',
    ) ??
      parseISODate(root.dataset.value ?? '') ?? {
        year: parts.month.year,
        month: parts.month.month,
        day: 1,
      };
    const key = event.key;

    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      commit(parts, current, 'commit');
      focusCell(grid, root.dataset.value ?? '');
      return;
    }
    if (key === 'Home' || key === 'End') {
      // Week start / week end relative to the current day.
      event.preventDefault();
      const offset = dayOfWeek(current);
      const positionInWeek = (offset - WEEK_STARTS_ON + 7) % 7;
      const delta = key === 'Home' ? -positionInWeek : 6 - positionInWeek;
      commit(parts, addDays(current, delta));
      focusCell(grid, root.dataset.value ?? '');
      return;
    }
    if (key === 'PageUp' || key === 'PageDown') {
      // Month walk without moving the day (clamped to the month's length);
      // Shift walks years.
      event.preventDefault();
      const direction = key === 'PageUp' ? -1 : 1;
      const target = addMonths({ ...current, day: 1 }, direction * (event.shiftKey ? 12 : 1));
      const clamped = {
        ...target,
        day: Math.min(current.day, daysInMonth(target.year, target.month)),
      };
      commit(parts, clamped);
      focusCell(grid, root.dataset.value ?? '');
      return;
    }

    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    const deltas: Record<string, number> = {
      [forward]: 1,
      [back]: -1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    const delta = deltas[key];
    if (delta === undefined) return;
    event.preventDefault();
    commit(parts, addDays(current, delta));
    focusCell(grid, root.dataset.value ?? '');
  });

  return parts;
}

function focusCell(grid: HTMLElement, iso: string): void {
  grid.querySelector<HTMLElement>(`[data-tlx-date="${iso}"]`)?.focus();
}

function initCalendars(
  root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document,
): void {
  if (root === undefined) return;
  for (const element of queryIncludingRoot<HTMLElement>(
    root,
    'tlx-calendar, [data-tlx-calendar]',
  )) {
    if (element.dataset.tlxCalendarBound === 'true') continue;
    element.dataset.tlxCalendarBound = 'true';
    createCalendar(element);
  }
}

export { initCalendars };

export type { CalendarParts } from '../interfaces/components/calendar.ts';
