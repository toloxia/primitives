import { describe, expect, it } from 'vitest';

import { createCalendar, renderMonth } from '@primitives/components/calendar';

function fixture(): HTMLElement {
  document.body.innerHTML = `
    <div data-tlx-calendar data-value="2026-10-03">
      <button type="button" data-tlx-prev aria-label="Previous month">‹</button>
      <span data-tlx-month-label>October 2026</span>
      <button type="button" data-tlx-next aria-label="Next month">›</button>
      <table role="grid" data-tlx-grid>
        <thead><tr><th>M</th><th>T</th><th>W</th><th>T</th><th>F</th><th>S</th><th>S</th></tr></thead>
      </table>
    </div>
  `;
  return document.querySelector<HTMLElement>('[data-tlx-calendar]')!;
}

describe('calendar', () => {
  it('renders a Monday-first month matrix with outside cells marked', () => {
    const root = fixture();
    const parts = createCalendar(root);

    expect(parts.label.textContent).toBe('October 2026');
    const cells = Array.from(root.querySelectorAll<HTMLElement>('[data-tlx-date]'));
    expect(cells.length % 7).toBe(0);
    expect(cells[0]!.dataset.tlxDate).toBe('2026-09-28'); // Monday of the first week
    expect(cells[0]!.hasAttribute('data-tlx-outside')).toBe(true);
    expect(cells.find((cell) => cell.dataset.tlxDate === '2026-10-01')!.hasAttribute('data-tlx-outside')).toBe(false);
  });

  it('selects a day on click and mirrors ISO data-value', () => {
    const root = fixture();
    createCalendar(root);

    const grid = root.querySelector<HTMLElement>('[data-tlx-grid]')!;
    grid.querySelector<HTMLElement>('[data-tlx-date="2026-10-15"]')!.click();

    expect(root.dataset.value).toBe('2026-10-15');
    expect(grid.querySelector<HTMLElement>('[data-tlx-date="2026-10-15"]')!.getAttribute('aria-selected')).toBe('true');
  });

  it('walks months with the prev/next buttons', () => {
    const root = fixture();
    const parts = createCalendar(root);

    root.querySelector<HTMLElement>('[data-tlx-next]')!.click();
    expect(parts.label.textContent).toBe('November 2026');

    root.querySelector<HTMLElement>('[data-tlx-prev]')!.click();
    root.querySelector<HTMLElement>('[data-tlx-prev]')!.click();
    expect(parts.label.textContent).toBe('September 2026');
  });

  it('moves a week per ArrowUp and re-renders across the month edge', () => {
    const root = fixture();
    const parts = createCalendar(root);
    root.dataset.value = '2026-10-01';

    const grid = root.querySelector<HTMLElement>('[data-tlx-grid]')!;
    grid.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));

    expect(root.dataset.value).toBe('2026-09-24');
    expect(parts.label.textContent).toBe('September 2026');
  });

  it('re-renders on demand via renderMonth', () => {
    const root = fixture();
    const parts = createCalendar(root);
    parts.month = { year: 2027, month: 0, day: 1 };
    renderMonth(parts);

    expect(parts.label.textContent).toBe('January 2027');
    expect(root.querySelector<HTMLElement>('[data-tlx-date="2027-01-01"]')).not.toBeNull();
  });
  it('moves exactly one year with Shift and PageDown', () => {
    const root = fixture();
    createCalendar(root);
    root.querySelector('[data-tlx-grid]')!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'PageDown', shiftKey: true, bubbles: true }),
    );
    expect(root.dataset.value).toBe('2027-10-03');
  });

  it('navigates from the focused day after using the month controls', () => {
    const root = fixture();
    createCalendar(root);
    root.querySelector<HTMLElement>('[data-tlx-next]')!.click();
    const day = root.querySelector<HTMLElement>('[data-tlx-date="2026-11-01"]')!;
    day.focus();
    day.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(root.dataset.value).toBe('2026-11-02');
  });

  it.each([
    ['2026-10-05', '2026-10-11'],
    ['2026-10-09', '2026-10-11'],
    ['2026-10-11', '2026-10-11'],
  ])('End moves from %s to the Sunday of the same week', (initial, expected) => {
    const root = fixture();
    root.dataset.value = initial;
    createCalendar(root);
    const selected = root.querySelector<HTMLElement>(`[data-tlx-date="${initial}"]`)!;
    selected.focus();
    selected.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
    expect(root.dataset.value).toBe(expected);
    expect((document.activeElement as HTMLElement).dataset.tlxDate).toBe(expected);
  });

  it('leaves modified and already-handled navigation keys alone', () => {
    const root = fixture();
    createCalendar(root);
    const selected = root.querySelector<HTMLElement>('[data-tlx-date="2026-10-03"]')!;
    selected.focus();
    const modified = new KeyboardEvent('keydown', { key: 'End', ctrlKey: true, bubbles: true, cancelable: true });
    selected.dispatchEvent(modified);
    expect(modified.defaultPrevented).toBe(false);
    expect(root.dataset.value).toBe('2026-10-03');
    const handled = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
    handled.preventDefault();
    selected.dispatchEvent(handled);
    expect(root.dataset.value).toBe('2026-10-03');
  });

});
