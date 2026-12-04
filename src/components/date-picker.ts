/**
 * Date picker: a text input plus a calendar panel, wired through the
 * Popover API (light dismiss, `Esc`) and the calendar module.
 *
 * Markup contract:
 *
 * ```html
 * <div data-tlx-date-picker>
 *   <input type="text" inputmode="numeric" placeholder="YYYY-MM-DD"
 *          aria-label="Appointment date" popovertarget="dp-panel" />
 *   <div id="dp-panel" popover>
 *     <div data-tlx-calendar data-value="2026-10-03">…</div>
 *   </div>
 * </div>
 * ```
 *
 * Picking a day writes ISO text into the input (clamped to `data-tlx-min` /
 * `data-tlx-max` when present) and closes the panel; typing a valid
 * `YYYY-MM-DD` selects it on the calendar. Dispatches `tlx:change` with the
 * ISO value on both paths.
 */

import { bindPanel, bindTriggerToggle, panelOpen, togglePanel } from './shared.ts';
import { createCalendar, renderMonth, type CalendarParts } from './calendar.ts';
import { compareCalendarDates, parseISODate, toISODate, type CalendarDate } from '../date/date-math.ts';

function clamp(date: CalendarDate, min: string | undefined, max: string | undefined): CalendarDate {
  const floor = parseISODate(min ?? '');
  const ceiling = parseISODate(max ?? '');
  if (floor !== null && compareCalendarDates(date, floor) < 0) return floor;
  if (ceiling !== null && compareCalendarDates(date, ceiling) > 0) return ceiling;
  return date;
}

function initDatePickers(root: ParentNode = document): void {
  for (const element of root.querySelectorAll<HTMLElement>('tlx-date-picker, [data-tlx-date-picker]')) {
    if (element.dataset.tlxDatePickerBound === 'true') continue;
    element.dataset.tlxDatePickerBound = 'true';

    const input = element.querySelector<HTMLInputElement>('input');
    const panel = element.querySelector<HTMLElement>('[popover]');
    const calendarRoot = element.querySelector<HTMLElement>('tlx-calendar, [data-tlx-calendar]');
    if (input === null || panel === null || calendarRoot === null) continue;

    if (!input.hasAttribute('role')) input.setAttribute('role', 'combobox');
    if (!input.hasAttribute('aria-haspopup')) input.setAttribute('aria-haspopup', 'dialog');
    if (panel.id !== '' && !input.hasAttribute('aria-controls')) {
      input.setAttribute('aria-controls', panel.id);
    }
    if (!panel.hasAttribute('role')) panel.setAttribute('role', 'dialog');
    if (!panel.hasAttribute('aria-label') && !panel.hasAttribute('aria-labelledby')) {
      const name = input.getAttribute('aria-label');
      panel.setAttribute('aria-label', name === null ? 'Calendar' : `${name} calendar`);
    }

    let calendar: CalendarParts;
    try {
      calendar = createCalendar(calendarRoot);
    } catch {
      continue; // the calendar contract (grid + label) is missing; stay inert
    }

    const focusSelected = (): void => {
      const selected =
        calendar.grid.querySelector<HTMLElement>('[data-tlx-date][aria-selected="true"]') ??
        calendar.grid.querySelector<HTMLElement>('[data-tlx-date]:not([data-tlx-outside])');
      selected?.focus();
    };

    // ArrowDown opens from the keyboard and lands on the selected day;
    // pointer opens leave focus in the input so the user can type.
    let focusGridOnOpen = false;
    bindPanel(input, panel, () => {
      if (!focusGridOnOpen) return;
      focusGridOnOpen = false;
      focusSelected();
    });

    calendar.root.addEventListener('tlx:change', (event) => {
      const detail = (event as CustomEvent).detail as { value?: string; source?: string } | undefined;
      const picked = parseISODate(detail?.value ?? '');
      if (picked === null) return;
      input.value = toISODate(clamp(picked, element.dataset.tlxMin, element.dataset.tlxMax));
      input.dispatchEvent(
        new CustomEvent('tlx:change', { bubbles: true, detail: { value: input.value } }),
      );
      if (detail?.source === 'commit') {
        togglePanel(panel, false);
        input.focus();
      }
    });

    // The input carries no popovertarget (button-only in HTML): a click
    // opens the panel from script and leaves focus in the field.
    input.addEventListener('click', () => {
      focusGridOnOpen = false;
    });
    bindTriggerToggle(input, panel);
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowDown') return;
      event.preventDefault();
      focusGridOnOpen = true;
      if (panelOpen(panel)) {
        focusSelected();
        focusGridOnOpen = false;
      } else {
        togglePanel(panel, true);
      }
    });

    // A typed date selects on the calendar without closing the panel.
    input.addEventListener('change', () => {
      const typed = parseISODate(input.value);
      if (typed === null) return;
      const clean = clamp(typed, element.dataset.tlxMin, element.dataset.tlxMax);
      input.value = toISODate(clean);
      calendar.root.dataset.value = toISODate(clean);
      calendar.month = clean;
      renderMonth(calendar);
      calendar.root.dispatchEvent(
        new CustomEvent('tlx:change', { detail: { value: toISODate(clean), source: 'typed' } }),
      );
    });
  }
}

export { initDatePickers };
