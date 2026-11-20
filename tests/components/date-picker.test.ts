import { describe, expect, it } from 'vitest';

import { initDatePickers } from '@primitives/components/date-picker';

function fixture(): { root: HTMLElement; input: HTMLInputElement; panel: HTMLElement } {
  document.body.innerHTML = `
    <div data-tlx-date-picker>
      <input type="text" inputmode="numeric" placeholder="YYYY-MM-DD" aria-label="Date" popovertarget="dp" />
      <div id="dp" popover>
        <div data-tlx-calendar data-value="2026-10-03">
          <button type="button" data-tlx-prev aria-label="Previous month">‹</button>
          <span data-tlx-month-label></span>
          <button type="button" data-tlx-next aria-label="Next month">›</button>
          <table role="grid" data-tlx-grid></table>
        </div>
      </div>
    </div>
  `;
  return {
    root: document.querySelector<HTMLElement>('[data-tlx-date-picker]')!,
    input: document.querySelector<HTMLInputElement>('input')!,
    panel: document.getElementById('dp')!,
  };
}

describe('date picker', () => {
  it('gives the input combobox semantics wired to the panel', () => {
    const { input } = fixture();
    initDatePickers();

    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-haspopup')).toBe('dialog');
    expect(input.getAttribute('aria-controls')).toBe('dp');
  });

  it('writes the picked day into the input and dispatches change', () => {
    const { root, input } = fixture();
    initDatePickers();

    let value: string | undefined;
    input.addEventListener('tlx:change', (event) => (value = (event as CustomEvent).detail.value));

    const calendar = root.querySelector<HTMLElement>('[data-tlx-calendar]')!;
    calendar.querySelector<HTMLElement>('[data-tlx-date="2026-10-15"]')!.click();

    expect(input.value).toMatch(/15$/);
    expect(value).toBe(input.value);
  });

  it('selects a typed date onto the calendar', () => {
    const { root, input } = fixture();
    initDatePickers();

    input.value = '2026-12-25';
    input.dispatchEvent(new Event('change', { bubbles: true }));

    const calendar = root.querySelector<HTMLElement>('[data-tlx-calendar]')!;
    expect(calendar.dataset.value).toBe('2026-12-25');
  });

  it('clamps typed dates to data-tlx-max', () => {
    const { root, input } = fixture();
    root.dataset.tlxMax = '2026-10-31';
    initDatePickers();

    input.value = '2026-12-25';
    input.dispatchEvent(new Event('change', { bubbles: true }));

    expect(input.value).toBe('2026-10-31');
  });
});
