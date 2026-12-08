import { describe, expect, it } from 'vitest';

import { initListboxes } from '@primitives/components/listbox';

function fixture(multi = false): HTMLElement {
  document.body.innerHTML = `
    <ul role="listbox" data-tlx-listbox ${multi ? 'aria-multiselectable="true"' : ''} aria-label="Formats">
      <li role="option" data-value="png" aria-selected="true">PNG</li>
      <li role="option" data-value="webp">WebP</li>
      <li role="option" data-value="avif" aria-disabled="true">AVIF</li>
    </ul>
  `;
  return document.querySelector<HTMLElement>('[role="listbox"]')!;
}

describe('listbox', () => {
  it('mirrors the authored selection immediately', () => {
    const listbox = fixture(true);
    initListboxes();
    expect(listbox.dataset.value).toBe('png');
  });

  it('does not navigate to or activate a natively disabled option', () => {
    document.body.innerHTML = `
      <div role="listbox" data-tlx-listbox>
        <button role="option" data-value="one">One</button>
        <button role="option" data-value="two" disabled>Two</button>
        <button role="option" data-value="three">Three</button>
      </div>
    `;
    const listbox = document.querySelector<HTMLElement>('[role="listbox"]')!;
    initListboxes();
    listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 't', bubbles: true }));
    expect(document.activeElement?.getAttribute('data-value')).toBe('three');
    listbox.querySelector('[data-value="two"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(listbox.dataset.value).not.toBe('two');
  });

  it('moves focus with arrows, skipping the disabled option', () => {
    const listbox = fixture();
    initListboxes();

    listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));

    expect(document.activeElement?.dataset.value).toBe('webp');
  });

  it('selects exclusively on click and mirrors data-value', () => {
    const listbox = fixture();
    initListboxes();

    listbox.querySelector<HTMLElement>('[data-value="webp"]')!.click();

    expect(listbox.dataset.value).toBe('webp');
    expect(listbox.querySelector<HTMLElement>('[data-value="png"]')!.getAttribute('aria-selected')).toBe('false');
    expect(listbox.querySelector<HTMLElement>('[data-value="webp"]')!.getAttribute('aria-selected')).toBe('true');
  });

  it('selects additively with ctrl-click in multiselect mode', () => {
    const listbox = fixture(true);
    initListboxes();

    listbox
      .querySelector<HTMLElement>('[data-value="webp"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }));

    expect(listbox.dataset.value.split(' ').sort()).toEqual(['png', 'webp']);
  });

  it('toggles multi-select options with an ordinary click', () => {
    const listbox = fixture(true);
    initListboxes();
    const second = listbox.querySelector<HTMLElement>('[data-value="webp"]')!;
    second.click();
    expect(listbox.dataset.value.split(' ').sort()).toEqual(['png', 'webp']);
    second.click();
    expect(listbox.dataset.value).toBe('png');
  });

  it('moves with typeahead', () => {
    const listbox = fixture();
    initListboxes();

    listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', bubbles: true }));

    expect(document.activeElement?.dataset.value).toBe('webp');
  });

  it('moves the tab stop with typeahead focus', () => {
    const listbox = fixture();
    initListboxes();
    listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', bubbles: true }));
    expect(listbox.querySelector('[data-value="webp"]')?.getAttribute('tabindex')).toBe('0');
    expect(listbox.querySelector('[data-value="png"]')?.getAttribute('tabindex')).toBe('-1');
  });

  it('falls back to the clicked option when the range anchor becomes disabled', () => {
    const listbox = fixture(true);
    initListboxes();
    listbox.querySelector('[data-value="png"]')!.setAttribute('aria-disabled', 'true');
    listbox.querySelector<HTMLElement>('[data-value="webp"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
    expect(listbox.dataset.value).toBe('webp');
  });

  it('emits tlx:change with values', () => {
    const listbox = fixture();
    initListboxes();

    let values: string[] = [];
    listbox.addEventListener('tlx:change', (event) => {
      values = (event as CustomEvent).detail.values;
    });
    listbox.querySelector<HTMLElement>('[data-value="webp"]')!.click();

    expect(values).toEqual(['webp']);
  });
});

  it('starts its tab stop on the selected option', () => {
    const listbox = fixture();
    listbox.querySelector('[data-value="png"]')!.setAttribute('aria-selected', 'false');
    listbox.querySelector('[data-value="webp"]')!.setAttribute('aria-selected', 'true');
    initListboxes();
    expect(listbox.querySelector('[data-value="webp"]')!.getAttribute('tabindex')).toBe('0');
    expect(listbox.querySelector('[data-value="png"]')!.getAttribute('tabindex')).toBe('-1');
  });

  it('toggles an option with Space without discarding other selections', () => {
    const listbox = fixture(true);
    initListboxes();
    const second = listbox.querySelector<HTMLElement>('[data-value="webp"]')!;
    listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    second.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    expect(listbox.dataset.value.split(' ').sort()).toEqual(['png', 'webp']);
    second.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    expect(listbox.dataset.value).toBe('png');
  });

  it('extends the selection with Shift and arrow keys', () => {
    const listbox = fixture(true);
    initListboxes();
    listbox.querySelector<HTMLElement>('[data-value="png"]')!.focus();
    listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true, bubbles: true, cancelable: true }));
    expect(listbox.dataset.value.split(' ').sort()).toEqual(['png', 'webp']);
  });
