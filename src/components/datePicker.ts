import { queryIncludingRoot } from '../internal/query.ts';

/**
 * Date picker: a text input plus a calendar panel, wired through the
 * Popover API (light dismiss, `Esc`) and the calendar module.
 *
 * Markup contract:
 *
 * ```html
 * <tlx-date-picker>
 *   <tlx-date-picker-input inputmode="numeric" placeholder="YYYY-MM-DD"
 *                          aria-label="Appointment date"></tlx-date-picker-input>
 *   <tlx-date-picker-trigger aria-label="Choose a date">Calendar</tlx-date-picker-trigger>
 *   <div id="dp-panel" popover>
 *     <tlx-calendar data-value="2026-10-03">
 *       <tlx-calendar-prev aria-label="Previous month">‹</tlx-calendar-prev>
 *       <tlx-calendar-month-label></tlx-calendar-month-label>
 *       <tlx-calendar-next aria-label="Next month">›</tlx-calendar-next>
 *       <tlx-calendar-grid></tlx-calendar-grid>
 *     </tlx-calendar>
 *   </div>
 * </tlx-date-picker>
 * ```
 *
 * Picking a day writes ISO text into the input (clamped to `data-tlx-min` /
 * `data-tlx-max` when present) and closes the panel; typing a valid
 * `YYYY-MM-DD` selects it on the calendar. Dispatches `tlx:change` with the
 * ISO value on both paths. An optional button marked
 * `<tlx-date-picker-trigger>` opens the panel instead of input clicks.
 */

import { bindPanel, bindTriggerToggle, panelOpen, togglePanel } from './shared.ts';
import { createCalendar, renderMonth, type CalendarParts } from './calendar.ts';
import { compareCalendarDates, parseISODate, toISODate, type CalendarDate } from '../date/dateMath.ts';

function clamp(date: CalendarDate, min: string | undefined, max: string | undefined): CalendarDate {
  const floor = parseISODate(min ?? '');
  const ceiling = parseISODate(max ?? '');
  if (floor !== null && compareCalendarDates(date, floor) < 0) return floor;
  if (ceiling !== null && compareCalendarDates(date, ceiling) > 0) return ceiling;
  return date;
}

function initDatePickers(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  for (const element of queryIncludingRoot<HTMLElement>(root, 'tlx-date-picker, [data-tlx-date-picker]')) {
    if (element.dataset.tlxDatePickerBound === 'true') continue;

    const input = element.querySelector<HTMLInputElement>('input');
    const panel = element.querySelector<HTMLElement>('[popover]');
    const calendarRoot = element.querySelector<HTMLElement>('tlx-calendar, [data-tlx-calendar]');
    const trigger = element.querySelector<HTMLElement>('[data-tlx-date-picker-trigger]');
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
    element.dataset.tlxDatePickerBound = 'true';

    // The standalone calendar uses its selected value as its navigation
    // cursor. Preserve the picker's committed value independently so an
    // abandoned keyboard move does not become a selection on the next open.
    let committedValue = parseISODate(input.value) !== null
      ? input.value
      : (calendar.root.dataset.value ?? '');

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

    // Restore after bindPanel has returned focus from a dismissed grid cell;
    // rendering first would detach the focused cell before it can do so.
    panel.addEventListener('toggle', () => {
      if (panelOpen(panel)) return;
      if (committedValue === '') delete calendar.root.dataset.value;
      else calendar.root.dataset.value = committedValue;
      const selectedDate = parseISODate(committedValue);
      if (selectedDate !== null) calendar.month = selectedDate;
      renderMonth(calendar);
    });

    calendar.root.addEventListener('tlx:change', (event) => {
      const detail = (event as CustomEvent).detail as { value?: string; source?: string } | undefined;
      // Calendar navigation moves the active day; it is not a selection.
      // Keep its internal event from reaching date-picker consumers as a
      // second, premature change notification.
      event.stopPropagation();
      if (detail?.source === 'navigate') return;
      const picked = parseISODate(detail?.value ?? '');
      if (picked === null) return;
      const clean = clamp(picked, element.dataset.tlxMin, element.dataset.tlxMax);
      input.value = toISODate(clean);
      committedValue = input.value;
      if (calendar.root.dataset.value !== input.value) {
        calendar.root.dataset.value = input.value;
        calendar.month = clean;
        renderMonth(calendar);
      }
      input.dispatchEvent(
        new CustomEvent('tlx:change', { bubbles: true, detail: { value: input.value } }),
      );
      if (detail?.source === 'commit') {
        togglePanel(panel, false);
        // The calendar's key handler completes after this event and may
        // focus a grid cell. Restore focus after that handler has returned.
        queueMicrotask(() => input.focus());
      }
    });

    // An explicit trigger allows clicking and editing the input without
    // opening the calendar. Existing input-only pickers retain their
    // click-to-open behavior.
    if (trigger !== null) {
      if (!trigger.hasAttribute('aria-haspopup')) trigger.setAttribute('aria-haspopup', 'dialog');
      if (panel.id !== '' && !trigger.hasAttribute('aria-controls')) trigger.setAttribute('aria-controls', panel.id);
      bindPanel(trigger, panel);
      bindTriggerToggle(trigger, panel);
    } else {
      input.addEventListener('click', () => { focusGridOnOpen = false; });
      bindTriggerToggle(input, panel);
    }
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
