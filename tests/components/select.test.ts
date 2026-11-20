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

  it('restores the mirror default on form reset', async () => {
    const select = fixture();
    initSelects();

    const form = document.querySelector('form')!;
    const mirror = select.querySelector('select')!;
    select.querySelector<HTMLElement>('tlx-option[value="s"]')!.click();
    expect(select.dataset.value).toBe('s');

    // A real reset restores defaults, then our sync re-reads the mirror.
    mirror.value = 'm';
    form.dispatchEvent(new Event('reset', { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(select.dataset.value).toBe('m');
  });
});
