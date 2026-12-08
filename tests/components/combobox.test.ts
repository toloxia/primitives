import { describe, expect, it } from 'vitest';

import { initComboboxes } from '@primitives/components/combobox';
import { initListboxes } from '@primitives/components/listbox';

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
  it('initializes a composed popup from an authored selected option', () => {
    document.body.innerHTML = `
      <div data-tlx-combobox>
        <input role="combobox" aria-label="Format" value="PNG">
        <tlx-listbox role="listbox" popover>
          <tlx-option role="option" data-value="png" aria-selected="true">PNG</tlx-option>
          <tlx-option role="option" value="webp">WebP</tlx-option>
        </tlx-listbox>
      </div>`;
    initListboxes();
    initComboboxes();
    const input = document.querySelector<HTMLInputElement>('input')!;
    const listbox = document.querySelector<HTMLElement>('tlx-listbox')!;
    expect(input.dataset.value).toBe('png');
    expect(listbox.dataset.value).toBe('png');
    expect(listbox.querySelector('[value="webp"]')?.getAttribute('aria-selected')).toBe('false');
  });

  it('keeps a composed listbox synchronized across mouse and keyboard selection and edits', () => {
    document.body.innerHTML = `
      <div data-tlx-combobox>
        <input role="combobox" aria-label="Format">
        <tlx-listbox role="listbox" popover>
          <tlx-option role="option" tabindex="-1" data-value="png">PNG</tlx-option>
          <tlx-option role="option" tabindex="-1" value="webp">WebP</tlx-option>
        </tlx-listbox>
      </div>`;
    const root = document.querySelector<HTMLElement>('[data-tlx-combobox]')!;
    const input = root.querySelector<HTMLInputElement>('input')!;
    const listbox = root.querySelector<HTMLElement>('tlx-listbox')!;
    const options = listbox.querySelectorAll<HTMLElement>('[role="option"]');
    listbox.matches = (selector) => selector === ':popover-open';
    initListboxes();
    initComboboxes();
    const changes: unknown[] = [];
    root.addEventListener('tlx:change', (event) => changes.push((event as CustomEvent).detail));
    input.focus();

    options[1]!.focus();
    options[1]!.click();
    expect(input.dataset.value).toBe('webp');
    expect(listbox.dataset.value).toBe('webp');
    expect(document.activeElement).toBe(input);
    expect(changes).toEqual([{ value: 'webp' }]);

    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(input.hasAttribute('data-value')).toBe(false);
    expect(listbox.dataset.value).toBe('');
    expect(options[1]!.getAttribute('aria-selected')).toBe('false');

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(input.dataset.value).toBe('png');
    expect(listbox.dataset.value).toBe('png');
    expect(options[0]!.getAttribute('aria-selected')).toBe('true');
    expect(changes).toEqual([{ value: 'webp' }, { value: 'png' }]);
  });

  it('filters options as the user types (startsWith)', () => {
    const { root, input } = fixture();
    initComboboxes();

    input.value = 'w';
    input.dispatchEvent(new Event('input', { bubbles: true }));

    const hidden = Array.from(root.querySelectorAll<HTMLElement>('[role="option"][hidden]'));
    expect(hidden.map((option) => option.dataset.value)).toEqual(['png', 'avif']);
  });

  it('preserves authored hidden options across automatic filtering', () => {
    const { input, listbox } = fixture();
    const hidden = listbox.querySelector<HTMLElement>('[data-value="png"]')!;
    hidden.hidden = true;
    initComboboxes();
    input.value = 'p';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(hidden.hidden).toBe(true);
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(hidden.hidden).toBe(true);
    expect(listbox.querySelector<HTMLElement>('[data-value="webp"]')!.hidden).toBe(false);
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

  it('starts ArrowUp on the last available option', () => {
    const { input, listbox } = fixture();
    initComboboxes();
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
    expect(input.getAttribute('aria-activedescendant')).toBe(
      listbox.querySelector<HTMLElement>('[data-value="avif"]')!.id,
    );
  });

  it('keeps the keyboard highlight when a delayed opening toggle is delivered', () => {
    const { input, listbox } = fixture();
    initComboboxes();
    Object.defineProperty(listbox, 'matches', { value: () => false, configurable: true });
    listbox.showPopover = () => {
      Object.defineProperty(listbox, 'matches', { value: () => true, configurable: true });
    };
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    const active = input.getAttribute('aria-activedescendant');
    expect(active).toBeTruthy();
    listbox.dispatchEvent(new Event('toggle'));
    expect(input.getAttribute('aria-activedescendant')).toBe(active);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(input.value).toBe('PNG');
  });

  it('clears the active option after the panel closes', () => {
    const { input, listbox } = fixture();
    initComboboxes();
    Object.defineProperty(listbox, 'matches', { value: () => true, configurable: true });
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    expect(input.getAttribute('aria-activedescendant')).toBeTruthy();
    Object.defineProperty(listbox, 'matches', { value: () => false, configurable: true });
    listbox.dispatchEvent(new Event('toggle'));
    expect(input.hasAttribute('aria-activedescendant')).toBe(false);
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

  it('clears the selected id and option when the user edits the picked text', () => {
    const { input, listbox } = fixture();
    initComboboxes();
    const option = listbox.querySelector<HTMLElement>('[data-value="webp"]')!;
    option.click();
    expect(input.dataset.value).toBe('webp');
    input.value = 'W';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(input.hasAttribute('data-value')).toBe(false);
    expect(option.getAttribute('aria-selected')).toBe('false');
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

  it('binds when the input and listbox arrive after the root', () => {
    document.body.innerHTML = '<div data-tlx-combobox></div>';
    const root = document.querySelector<HTMLElement>('[data-tlx-combobox]')!;
    initComboboxes();
    root.innerHTML = '<input role="combobox"><ul role="listbox"><li role="option">One</li></ul>';
    initComboboxes();
    const input = root.querySelector<HTMLInputElement>('input')!;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(input.getAttribute('aria-activedescendant')).toBe(root.querySelector('[role="option"]')!.id);
  });

  it('does not activate or select hidden and natively disabled options', () => {
    const { input, listbox } = fixture();
    listbox.innerHTML = '<button role="option" hidden>Hidden</button><button role="option" disabled>Disabled</button><button role="option">Available</button>';
    initComboboxes();
    for (const option of Array.from(listbox.querySelectorAll<HTMLButtonElement>('button')).slice(0, 2)) {
      option.dispatchEvent(new MouseEvent('pointermove', { bubbles: true }));
      option.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    expect(input.value).toBe('');
    expect(input.hasAttribute('aria-activedescendant')).toBe(false);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(input.getAttribute('aria-activedescendant')).toBe(listbox.lastElementChild!.id);
  });

  it('does not change externally managed visibility in manual filter mode', () => {
    const { root, input, listbox } = fixture();
    root.dataset.tlxFilter = 'manual';
    const hidden = listbox.querySelector<HTMLElement>('[data-value="png"]')!;
    hidden.hidden = true;
    initComboboxes();
    input.value = 'w';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(hidden.hidden).toBe(true);
  });
