import { describe, expect, it, vi } from 'vitest';

import { initDatePickers } from '@primitives/components/datePicker';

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
  it('binds after its input, panel, and calendar grid arrive', () => {
    document.body.innerHTML = '<div data-tlx-date-picker></div>';
    const root = document.querySelector<HTMLElement>('[data-tlx-date-picker]')!;
    initDatePickers();
    root.innerHTML = '<input aria-label="Date"><div id="late-panel" popover><div data-tlx-calendar data-value="2026-10-03"><span data-tlx-month-label></span></div></div>';
    initDatePickers();
    const calendar = root.querySelector<HTMLElement>('[data-tlx-calendar]')!;
    calendar.insertAdjacentHTML('beforeend', '<table data-tlx-grid></table>');
    initDatePickers();

    expect(root.querySelector('input')?.getAttribute('aria-controls')).toBe('late-panel');
    expect(calendar.querySelector('[data-tlx-date]')).not.toBeNull();
  });

  it('gives the input combobox semantics wired to the panel', () => {
    const { input } = fixture();
    initDatePickers();

    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-haspopup')).toBe('dialog');
    expect(input.getAttribute('aria-controls')).toBe('dp');
  });

  it('opens from an explicit trigger without opening when the input is clicked', () => {
    const { root, input, panel } = fixture();
    const trigger = document.createElement('button');
    trigger.setAttribute('data-tlx-date-picker-trigger', '');
    root.insertBefore(trigger, panel);
    panel.showPopover = vi.fn();
    initDatePickers();

    input.click();
    expect(panel.showPopover).not.toHaveBeenCalled();
    trigger.click();
    expect(panel.showPopover).toHaveBeenCalledOnce();
    expect(trigger.getAttribute('aria-controls')).toBe('dp');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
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

  it('does not commit keyboard navigation until the day is confirmed', async () => {
    const { root, input } = fixture();
    initDatePickers();
    const changes: string[] = [];
    root.addEventListener('tlx:change', (event) => changes.push((event as CustomEvent).detail.value));
    const selected = root.querySelector<HTMLElement>('[data-tlx-date="2026-10-03"]')!;
    selected.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(input.value).toBe('');
    expect(changes).toEqual([]);

    root.querySelector<HTMLElement>('[data-tlx-date="2026-10-04"]')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await Promise.resolve();
    expect(input.value).toBe('2026-10-04');
    expect(changes).toEqual(['2026-10-04']);
    expect(document.activeElement).toBe(input);
  });

  it('keeps the calendar in sync when a picked date is clamped', () => {
    const { root, input } = fixture();
    root.dataset.tlxMax = '2026-10-10';
    initDatePickers();
    root.querySelector<HTMLElement>('[data-tlx-date="2026-10-15"]')!.click();
    expect(input.value).toBe('2026-10-10');
    expect(root.querySelector<HTMLElement>('[data-tlx-calendar]')!.dataset.value).toBe('2026-10-10');
    expect(root.querySelector('[data-tlx-date="2026-10-10"]')?.getAttribute('aria-selected')).toBe('true');
  });

  it('restores the committed day when keyboard navigation is dismissed', () => {
    const { root, input, panel } = fixture();
    let open = false;
    panel.matches = vi.fn((selector: string) => selector === ':popover-open' && open);
    initDatePickers();
    // jsdom treats a popover as closed regardless of the mocked state.
    panel.removeAttribute('popover');
    input.value = '2026-10-03';
    input.dispatchEvent(new Event('change', { bubbles: true }));
    const selected = root.querySelector<HTMLElement>('[data-tlx-date="2026-10-03"]')!;
    selected.focus();
    selected.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(root.querySelector<HTMLElement>('[data-tlx-calendar]')!.dataset.value).toBe('2026-10-04');
    expect(input.value).toBe('2026-10-03');
    root.querySelector<HTMLElement>('[data-tlx-date="2026-10-04"]')!.focus();
    expect(document.activeElement?.getAttribute('data-tlx-date')).toBe('2026-10-04');
    // Popover Escape/light-dismiss emits toggle after the panel closes.
    panel.dispatchEvent(new Event('toggle'));
    expect(document.activeElement).toBe(input);
    open = true;
    panel.dispatchEvent(new Event('toggle'));
    expect(root.querySelector<HTMLElement>('[data-tlx-calendar]')!.dataset.value).toBe('2026-10-03');
    expect(root.querySelector('[data-tlx-date="2026-10-03"]')?.getAttribute('aria-selected')).toBe('true');
    expect(input.value).toBe('2026-10-03');
  });
});
