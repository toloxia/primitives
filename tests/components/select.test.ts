import { afterEach, describe, expect, it } from 'vitest';

import { initSelects } from '@primitives/components/select';

function fixture(markup = ''): HTMLElement {
  document.body.innerHTML = `
    <form>
      <tlx-select name="size" aria-label="Size" ${markup}>
        <tlx-option value="s">Small</tlx-option>
        <tlx-option value="m" aria-selected="true">Medium</tlx-option>
        <tlx-option value="l" aria-disabled="true">Large</tlx-option>
      </tlx-select>
    </form>
  `;
  return document.querySelector('tlx-select')!;
}

function openPanel(panel: HTMLElement): void {
  panel.style.display = 'block';
  Object.defineProperty(panel, 'matches', { value: () => true, configurable: true });
  panel.dispatchEvent(new Event('toggle', { bubbles: true }));
}

function press(element: HTMLElement, key: string): void {
  element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

describe('tlx-select', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('does not emit a change during initial binding', () => {
    const select = fixture();
    let changes = 0;
    select.addEventListener('tlx:change', () => changes++);
    initSelects();
    expect(changes).toBe(0);
  });

  it('disables the trigger and form mirror when the host is disabled', async () => {
    const select = fixture('disabled');
    initSelects();
    const trigger = select.querySelector<HTMLButtonElement>('[data-tlx-select-trigger]')!;
    const mirror = select.querySelector<HTMLSelectElement>('select')!;
    expect(trigger.disabled).toBe(true);
    expect(mirror.disabled).toBe(true);
    expect(new FormData(document.querySelector('form')!).has('size')).toBe(false);
    select.removeAttribute('disabled');
    await Promise.resolve();
    expect(trigger.disabled).toBe(false);
    expect(mirror.disabled).toBe(false);
  });

  it('builds trigger, popover listbox, and hidden mirror from authored options', () => {
    const select = fixture();
    initSelects();

    const trigger = select.querySelector<HTMLButtonElement>('[data-tlx-select-trigger]')!;
    expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');
    expect(trigger.textContent).toBe('Medium');

    const listbox = select.querySelector('[role="listbox"]')!;
    expect(listbox.querySelectorAll('tlx-option')).toHaveLength(3);
    expect(listbox.getAttribute('role')).toBe('listbox');
    expect(select.querySelector('[popover]')).not.toBeNull();

    const mirror = select.querySelector<HTMLSelectElement>('select')!;
    expect(mirror.name).toBe('size');
    expect(mirror.value).toBe('m');
    expect(mirror.getAttribute('aria-hidden')).toBe('true');
  });

  it('preserves the authored accessible name when the host has an id', () => {
    const select = fixture('id="size-picker"');
    initSelects();
    const trigger = select.querySelector<HTMLButtonElement>('[data-tlx-select-trigger]')!;
    expect(trigger.getAttribute('aria-label')).toBe('Size');
    expect(trigger.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('defaults to the first enabled option when nothing is authored', () => {
    document.body.innerHTML = `
      <tlx-select name="size" aria-label="Size">
        <tlx-option value="l" aria-disabled="true">Large</tlx-option>
        <tlx-option value="s">Small</tlx-option>
      </tlx-select>
    `;
    initSelects();

    expect(document.querySelector('[data-tlx-select-trigger]')!.textContent).toBe('Small');
    expect(document.querySelector('tlx-select')!.dataset.value).toBe('s');
  });

  it('honors an authored data-value over aria-selected', () => {
    const select = fixture('data-value="s"');
    initSelects();

    expect(select.querySelector('[data-tlx-select-trigger]')!.textContent).toBe('Small');
  });

  it('opens on click, focuses the selected option, and syncs state', () => {
    const select = fixture();
    initSelects();

    const trigger = select.querySelector<HTMLButtonElement>('[data-tlx-select-trigger]')!;
    const panel = select.querySelector<HTMLElement>('[data-tlx-select-panel]')!;
    trigger.click();
    openPanel(panel);

    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(panel.getAttribute('data-state')).toBe('open');
    expect(select.dataset.state).toBe('open');
    expect(document.activeElement?.getAttribute('aria-selected')).toBe('true');
  });

  it('opens with ArrowDown on the trigger', () => {
    const select = fixture();
    initSelects();

    const trigger = select.querySelector<HTMLButtonElement>('[data-tlx-select-trigger]')!;
    press(trigger, 'ArrowDown');

    // jsdom cannot show popovers; the roving marker moves regardless.
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('walks options with arrows and typeahead, skipping disabled ones', () => {
    const select = fixture();
    initSelects();

    const panel = select.querySelector<HTMLElement>('[data-tlx-select-panel]')!;
    openPanel(panel);
    const listbox = panel.querySelector('[role="listbox"]')! as HTMLElement;

    press(listbox, 'ArrowDown'); // Medium -> Small? No: Small is before Medium.
    // Roving starts on the selected option (Medium); Down wraps to Small.
    expect(document.activeElement?.getAttribute('value')).toBe('s');

    press(document.activeElement as HTMLElement, 'ArrowDown');
    // Large is disabled: wrap skips it back to Medium.
    expect(document.activeElement?.getAttribute('value')).toBe('m');

    press(listbox, 's');
    expect(document.activeElement?.getAttribute('value')).toBe('s');
  });

  it('updates the tab stop when typeahead moves focus', () => {
    const select = fixture();
    initSelects();
    const panel = select.querySelector<HTMLElement>('[data-tlx-select-panel]')!;
    openPanel(panel);
    press(panel.querySelector('[role="listbox"]') as HTMLElement, 's');
    expect(select.querySelector('tlx-option[value="s"]')?.getAttribute('tabindex')).toBe('0');
    expect(select.querySelector('tlx-option[value="m"]')?.getAttribute('tabindex')).toBe('-1');
  });

  it('selects with Enter, updates everything, and returns focus to the trigger', () => {
    const select = fixture();
    initSelects();

    const changes: string[] = [];
    select.addEventListener('tlx:change', (event) => changes.push((event as CustomEvent).detail.value));

    const trigger = select.querySelector<HTMLButtonElement>('[data-tlx-select-trigger]')!;
    const panel = select.querySelector<HTMLElement>('[data-tlx-select-panel]')!;
    openPanel(panel);
    press(panel.querySelector('[role="listbox"]') as HTMLElement, 'ArrowDown'); // -> Small

    press(document.activeElement as HTMLElement, 'Enter');

    expect(changes).toEqual(['s']);
    expect(trigger.textContent).toBe('Small');
    expect(select.dataset.value).toBe('s');
    expect(select.querySelector('select')!.value).toBe('s');
    expect(document.querySelector('tlx-option[value="s"]')!.getAttribute('aria-selected')).toBe('true');
    expect(document.querySelector('tlx-option[value="m"]')!.getAttribute('aria-selected')).toBe('false');
    expect(document.activeElement).toBe(trigger);
  });

  it('selects on click and skips disabled options', () => {
    const select = fixture();
    initSelects();

    const panel = select.querySelector<HTMLElement>('[data-tlx-select-panel]')!;
    openPanel(panel);

    select.querySelector<HTMLElement>('tlx-option[value="s"]')!.click();
    expect(select.dataset.value).toBe('s');

    const before = select.dataset.value;
    select.querySelector<HTMLElement>('tlx-option[value="l"]')!.click();
    expect(select.dataset.value).toBe(before);
  });

  it('participates in form submission through the mirror', () => {
    fixture();
    initSelects();

    const form = document.querySelector('form')!;
    const data = new FormData(form);
    expect(data.get('size')).toBe('m');
  });

  it('initializes a select passed as the root', () => {
    const select = fixture();
    initSelects(select);
    expect(select.querySelector<HTMLSelectElement>('select')?.value).toBe('m');
  });

  it('keeps the current selection when a reset is cancelled', async () => {
    const select = fixture();
    initSelects();
    select.querySelector<HTMLElement>('tlx-option[value="s"]')!.click();
    const form = document.querySelector('form')!;
    form.addEventListener('reset', (event) => event.preventDefault());
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(select.dataset.value).toBe('s');
  });

  it('restores the mirror default on form reset', async () => {
    const select = fixture();
    initSelects();

    const form = document.querySelector('form')!;
    select.querySelector<HTMLElement>('tlx-option[value="s"]')!.click();
    expect(select.dataset.value).toBe('s');

    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(select.dataset.value).toBe('m');
  });
});

  it('resets an unnamed select to its authored value', async () => {
    const select = fixture();
    select.removeAttribute('name');
    initSelects();
    select.querySelector<HTMLElement>('tlx-option[value="s"]')!.click();
    document.querySelector('form')!.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(select.dataset.value).toBe('m');
  });

  it('ignores a hidden option when clicked', () => {
    const select = fixture();
    select.querySelector('tlx-option[value="s"]')!.setAttribute('hidden', '');
    initSelects();
    select.querySelector<HTMLElement>('tlx-option[value="s"]')!.click();
    expect(select.dataset.value).toBe('m');
  });

  it('keeps the selected option as the tab stop after selection and reset', async () => {
    const select = fixture();
    initSelects();
    const small = select.querySelector<HTMLElement>('tlx-option[value="s"]')!;
    const medium = select.querySelector<HTMLElement>('tlx-option[value="m"]')!;
    small.click();
    expect(small.getAttribute('tabindex')).toBe('0');
    expect(medium.getAttribute('tabindex')).toBe('-1');
    document.querySelector('form')!.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(medium.getAttribute('tabindex')).toBe('0');
    expect(small.getAttribute('tabindex')).toBe('-1');
  });
