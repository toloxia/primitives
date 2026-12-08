import { afterEach, describe, expect, it } from 'vitest';

import { initToolbars } from '@primitives/components/toolbar';

function fixture(attributes = ''): HTMLElement {
  document.body.innerHTML = `
    <tlx-toolbar aria-label="Formatting" ${attributes}>
      <button type="button" data-value="bold">Bold</button>
      <button type="button" data-value="italic">Italic</button>
      <button type="button" data-value="underline" disabled>Underline</button>
      <a href="/help">Help</a>
      <button type="button" data-value="last">Last</button>
    </tlx-toolbar>
  `;
  return document.querySelector('tlx-toolbar')!;
}

function press(element: HTMLElement, key: string): void {
  element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
}

describe('toolbar', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('keeps exactly one tab stop and skips disabled items', () => {
    const toolbar = fixture();
    initToolbars();

    const stops = Array.from(toolbar.querySelectorAll<HTMLElement>('[tabindex="0"]'));
    expect(stops).toHaveLength(1);
    expect(stops[0]!.dataset.value).toBe('bold');
    // The disabled button is outside the roving set entirely.
    expect(toolbar.querySelector('[data-value="underline"]')!.getAttribute('tabindex')).toBeNull();
  });

  it('walks forward and backward, wrapping past the ends', () => {
    const toolbar = fixture();
    initToolbars();

    const bold = toolbar.querySelector<HTMLElement>('[data-value="bold"]')!;
    bold.focus();
    press(bold, 'ArrowRight');
    expect(document.activeElement?.getAttribute('data-value')).toBe('italic');

    const italic = document.activeElement as HTMLElement;
    press(italic, 'ArrowLeft');
    expect(document.activeElement?.getAttribute('data-value')).toBe('bold');

    // Walk to the last item (arrows keep the roving marker in step), then
    // wrap: focus lands on the first enabled item, skipping the disabled one.
    let current = document.activeElement as HTMLElement;
    for (let i = 0; i < 4; i += 1) {
      press(current, 'ArrowRight');
      current = document.activeElement as HTMLElement;
    }
    expect(current.getAttribute('data-value')).toBe('bold');
  });

  it('jumps with Home and End', () => {
    const toolbar = fixture();
    initToolbars();

    toolbar.querySelector<HTMLElement>('[data-value="bold"]')!.focus();
    press(toolbar.querySelector<HTMLElement>('[data-value="bold"]')!, 'End');
    expect(document.activeElement?.getAttribute('data-value')).toBe('last');

    press(document.activeElement as HTMLElement, 'Home');
    expect(document.activeElement?.getAttribute('data-value')).toBe('bold');
  });

  it('swaps to Up/Down when vertical', () => {
    const toolbar = fixture('data-tlx-orientation="vertical"');
    initToolbars();

    const bold = toolbar.querySelector<HTMLElement>('[data-value="bold"]')!;
    bold.focus();
    press(bold, 'ArrowDown');
    expect(document.activeElement?.getAttribute('data-value')).toBe('italic');
    press(document.activeElement as HTMLElement, 'ArrowUp');
    expect(document.activeElement?.getAttribute('data-value')).toBe('bold');
  });

  it('reverses horizontal arrows in RTL', () => {
    const toolbar = fixture();
    toolbar.style.direction = 'rtl';
    initToolbars();

    const bold = toolbar.querySelector<HTMLElement>('[data-value="bold"]')!;
    bold.focus();
    press(bold, 'ArrowLeft');
    expect(document.activeElement?.getAttribute('data-value')).toBe('italic');
  });

  it('leaves arrow and Home/End keys to native text controls', () => {
    document.body.innerHTML = `
      <tlx-toolbar aria-label="Search">
        <button type="button">Options</button>
        <input type="text" aria-label="Query" />
      </tlx-toolbar>
    `;
    initToolbars();

    const input = document.querySelector('input')!;
    input.focus();
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
    );

    expect(document.activeElement).toBe(input);
  });

  it('binds the attribute tier the same way', () => {
    document.body.innerHTML = `
      <div role="toolbar" data-tlx-toolbar aria-label="Formatting">
        <button type="button">Bold</button>
        <button type="button">Italic</button>
      </div>
    `;
    initToolbars();

    const buttons = document.querySelectorAll('button');
    expect(buttons[0]!.getAttribute('tabindex')).toBe('0');
    expect(buttons[1]!.getAttribute('tabindex')).toBe('-1');
  });
  it('removes an aria-disabled control from the toolbar tab sequence', () => {
    document.body.innerHTML = '<div role="toolbar" data-tlx-toolbar><button aria-disabled="true">Unavailable</button><button>Available</button></div>';
    initToolbars();
    const buttons = document.querySelectorAll<HTMLButtonElement>('button');
    expect(buttons[0]!.tabIndex).toBe(-1);
    expect(buttons[1]!.tabIndex).toBe(0);
  });

  it('updates the tab stop when a toolbar item receives focus by pointer', () => {
    document.body.innerHTML = '<div role="toolbar" data-tlx-toolbar><button>First</button><button>Second</button></div>';
    initToolbars();
    const buttons = document.querySelectorAll<HTMLButtonElement>('button');
    buttons[1]!.focus();
    expect(buttons[0]!.tabIndex).toBe(-1);
    expect(buttons[1]!.tabIndex).toBe(0);
  });
});
