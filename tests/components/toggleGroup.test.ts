import { describe, expect, it } from 'vitest';

import { initToggleGroups } from '@primitives/components/toggleGroup';

function fixture(type?: string): { group: HTMLElement; buttons: HTMLElement[] } {
  document.body.innerHTML = `
    <tlx-toggle-group ${type ? `data-tlx-type="${type}"` : ''} aria-label="View">
      <tlx-button data-tlx-toggle data-value="list" aria-pressed="true">List</tlx-button>
      <tlx-button data-tlx-toggle data-value="grid">Grid</tlx-button>
      <tlx-button data-tlx-toggle data-value="table">Table</tlx-button>
    </tlx-toggle-group>
  `;
  const group = document.querySelector<HTMLElement>('tlx-toggle-group')!;
  return { group, buttons: [...group.querySelectorAll<HTMLElement>('[data-tlx-toggle]')] };
}

describe('toggle group', () => {
  it('keeps exactly one button pressed in single mode', () => {
    const { group, buttons } = fixture();
    initToggleGroups();

    buttons[2]!.click();

    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true']);
    expect(group.dataset.value).toBe('table');
  });

  it('refuses to clear the pressed button unless allow-none is set', () => {
    const { buttons } = fixture();
    initToggleGroups();

    buttons[0]!.click();
    expect(buttons[0]!.getAttribute('aria-pressed')).toBe('true');
  });

  it('presses independently in multiple mode', () => {
    const { group, buttons } = fixture('multiple');
    initToggleGroups();

    buttons[1]!.click();
    buttons[2]!.click();

    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'true', 'true']);
    expect(group.dataset.value).toBe('list grid table');
  });

  it('roves focus with arrows and Home/End', () => {
    const { group, buttons } = fixture();
    initToggleGroups();

    buttons[1]!.focus();
    group.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(buttons[2]);
    expect(buttons[2]!.getAttribute('tabindex')).toBe('0');

    group.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(buttons[0]);

    group.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    expect(document.activeElement).toBe(buttons[0]);
    group.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(document.activeElement).toBe(buttons[2]);
  });

  it('does not auto-press on arrow movement', () => {
    const { buttons } = fixture();
    initToggleGroups();

    buttons[0]!.focus();
    document.querySelector('tlx-toggle-group')!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );

    expect(buttons[1]!.getAttribute('aria-pressed')).toBe('false');
    expect(buttons[0]!.getAttribute('aria-pressed')).toBe('true');
  });

  it('leaves modified and already-handled navigation keys alone', () => {
    const { buttons } = fixture();
    initToggleGroups();
    buttons[0]!.focus();
    const modified = new KeyboardEvent('keydown', { key: 'ArrowRight', ctrlKey: true, bubbles: true, cancelable: true });
    buttons[0]!.dispatchEvent(modified);
    expect(modified.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(buttons[0]);
    const handled = new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true });
    handled.preventDefault();
    buttons[0]!.dispatchEvent(handled);
    expect(document.activeElement).toBe(buttons[0]);
  });

  it('skips disabled buttons when roving', () => {
    document.body.innerHTML = `
      <tlx-toggle-group aria-label="View">
        <tlx-button data-tlx-toggle data-value="list" aria-pressed="true">List</tlx-button>
        <tlx-button data-tlx-toggle data-value="grid" aria-disabled="true">Grid</tlx-button>
        <tlx-button data-tlx-toggle data-value="table">Table</tlx-button>
      </tlx-toggle-group>
    `;
    initToggleGroups();
    const group = document.querySelector<HTMLElement>('tlx-toggle-group')!;
    const buttons = [...group.querySelectorAll<HTMLElement>('[data-tlx-toggle]')];

    buttons[0]!.focus();
    group.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

    expect(document.activeElement).toBe(buttons[2]);
  });

  it('ignores dispatched clicks on natively disabled buttons', () => {
    document.body.innerHTML = '<div data-tlx-toggle-group><button data-tlx-toggle data-value="one" aria-pressed="true">One</button><button data-tlx-toggle data-value="two" disabled>Two</button></div>';
    const group = document.querySelector<HTMLElement>('[data-tlx-toggle-group]')!;
    initToggleGroups();
    const disabled = group.querySelector<HTMLButtonElement>('[disabled]')!;
    disabled.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(group.dataset.value).toBe('one');
    expect(disabled.getAttribute('aria-pressed')).toBe('false');
  });

  it('respects a click cancelled by an inner control', () => {
    const { group, buttons } = fixture();
    initToggleGroups();
    buttons[1]!.addEventListener('click', (event) => event.preventDefault());
    buttons[1]!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(group.dataset.value).toBe('list');
    expect(buttons[1]!.getAttribute('aria-pressed')).toBe('false');
  });
});
