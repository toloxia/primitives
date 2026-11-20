import { describe, expect, it } from 'vitest';

import { initComboboxes } from '@primitives/components/combobox';

function fixture(): { root: HTMLElement; input: HTMLInputElement; listbox: HTMLElement } {
  document.body.innerHTML = `
    <div data-tlx-combobox>
      <input role="combobox" aria-expanded="false" aria-autocomplete="list" popovertarget="opts" aria-label="Format" />
      <ul role="listbox" id="opts" popover data-tlx-combobox-list>
        <li role="option" data-value="png">PNG</li>
        <li role="option" data-value="webp">WebP</li>
        <li role="option" data-value="avif">AVIF</li>
      </ul>
    </div>
  `;
  return {
    root: document.querySelector<HTMLElement>('[data-tlx-combobox]')!,
    input: document.querySelector<HTMLInputElement>('input')!,
    listbox: document.getElementById('opts')!,
  };
}

describe('combobox', () => {
  it('filters options as the user types (startsWith)', () => {
    const { root, input } = fixture();
    initComboboxes();

    input.value = 'w';
    input.dispatchEvent(new Event('input', { bubbles: true }));

    const hidden = Array.from(root.querySelectorAll<HTMLElement>('[role="option"][hidden]'));
    expect(hidden.map((option) => option.dataset.value)).toEqual(['png', 'avif']);
  });

  it('opens on arrow-down and moves aria-activedescendant', () => {
    const { input, listbox } = fixture();
    initComboboxes();

    // jsdom has no popover engine; the state sync still runs off the event.
    Object.defineProperty(listbox, 'matches', { value: () => true, configurable: true });
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));

    expect(input.getAttribute('aria-activedescendant')).toBe(
      listbox.querySelector<HTMLElement>('[role="option"]')!.id,
    );
  });

  it('picks the active option with Enter', () => {
    const { input, listbox } = fixture();
    initComboboxes();

    Object.defineProperty(listbox, 'matches', { value: () => true, configurable: true });
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(input.value).toBe('PNG');
    expect(input.dataset.value).toBe('png');
    expect(listbox.querySelector<HTMLElement>('[data-value="png"]')!.getAttribute('aria-selected')).toBe('true');
  });

  it('picks on click', () => {
    const { input, listbox } = fixture();
    initComboboxes();

    listbox.querySelector<HTMLElement>('[data-value="webp"]')!.click();

    expect(input.value).toBe('WebP');
    expect(input.dataset.value).toBe('webp');
  });

  it('skips disabled options with arrows and refuses to pick them', () => {
    document.body.innerHTML = `
      <div data-tlx-combobox>
        <input role="combobox" aria-expanded="false" aria-autocomplete="list" popovertarget="opts" aria-label="Format" />
        <ul role="listbox" id="opts" popover data-tlx-combobox-list>
          <li role="option" data-value="png">PNG</li>
          <li role="option" data-value="webp" aria-disabled="true">WebP</li>
          <li role="option" data-value="avif">AVIF</li>
        </ul>
      </div>
    `;
    initComboboxes();
    const input = document.querySelector<HTMLInputElement>('input')!;
    const listbox = document.getElementById('opts')!;
    Object.defineProperty(listbox, 'matches', { value: () => true, configurable: true });

    // Down twice: PNG (0) -> WebP is disabled, skipped -> AVIF (2).
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(input.getAttribute('aria-activedescendant')).toBe(
      listbox.querySelector<HTMLElement>('[data-value="avif"]')!.id,
    );

    // Enter on a disabled active option would only happen via stale state;
    // the pick path still refuses it.
    const webp = listbox.querySelector<HTMLElement>('[data-value="webp"]')!;
    webp.removeAttribute('hidden');
    input.setAttribute('aria-activedescendant', webp.id!);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(input.value).toBe('');
    expect(webp.getAttribute('aria-selected')).not.toBe('true');
  });

  it('keeps focus on the input when Escape closes the panel', () => {
    const { input, listbox } = fixture();
    initComboboxes();
    Object.defineProperty(listbox, 'matches', { value: () => true, configurable: true });

    input.focus();
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(document.activeElement).toBe(input);
  });
});
