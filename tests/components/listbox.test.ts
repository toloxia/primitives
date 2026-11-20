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

  it('moves with typeahead', () => {
    const listbox = fixture();
    initListboxes();

    listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', bubbles: true }));

    expect(document.activeElement?.dataset.value).toBe('webp');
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
