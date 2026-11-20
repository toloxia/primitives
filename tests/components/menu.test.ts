import { afterEach, describe, expect, it } from 'vitest';

import { initMenus } from '@primitives/components/menu';

function fixture(): { trigger: HTMLElement; menu: HTMLElement } {
  document.body.innerHTML = `
    <button data-tlx-menu-trigger popovertarget="m" aria-haspopup="menu">Open</button>
    <div role="menu" id="m" popover data-tlx-menu>
      <button role="menuitem" data-value="rename">Rename</button>
      <button role="menuitemcheckbox" data-value="grid" aria-checked="false">Grid</button>
      <div role="group" aria-label="Sort">
        <button role="menuitemradio" data-value="newest" aria-checked="true">Newest</button>
        <button role="menuitemradio" data-value="oldest">Oldest</button>
      </div>
    </div>
  `;
  return {
    trigger: document.querySelector<HTMLElement>('[data-tlx-menu-trigger]')!,
    menu: document.getElementById('m')!,
  };
}

/** jsdom has no popover engine: fake the open state, then fire the toggle. */
function openPanel(menu: HTMLElement): void {
  Object.defineProperty(menu, 'matches', { value: () => true, configurable: true });
  menu.dispatchEvent(new Event('toggle', { bubbles: true }));
}

describe('menu', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('focuses the first item when the panel opens and syncs trigger state', () => {
    const { trigger, menu } = fixture();
    initMenus();

    openPanel(menu);

    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(menu.getAttribute('data-state')).toBe('open');
    expect(document.activeElement?.getAttribute('role')).toBe('menuitem');
  });

  it('roves with arrow keys and skips nothing when all items are enabled', () => {
    const { menu } = fixture();
    initMenus();
    openPanel(menu);

    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));

    expect(document.activeElement?.textContent).toBe('Grid');
  });

  it('toggles a checkbox item and keeps the menu open', () => {
    const { trigger, menu } = fixture();
    initMenus();
    openPanel(menu);

    const checkbox = menu.querySelector<HTMLElement>('[role="menuitemcheckbox"]')!;
    checkbox.click();

    expect(checkbox.getAttribute('aria-checked')).toBe('true');
    // Stateful items stay open: the close branch never runs, so focus is
    // not returned to the trigger (jsdom cannot observe hidePopover; the
    // real close path is simulated below).
    expect(document.activeElement).not.toBe(trigger);

    // The real close path: hidePopover fires the toggle event.
    Object.defineProperty(menu, 'matches', { value: () => false, configurable: true });
    menu.dispatchEvent(new Event('toggle', { bubbles: true }));

    expect(menu.getAttribute('data-state')).toBe('closed');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps radio items exclusive and open inside their group', () => {
    const { trigger, menu } = fixture();
    initMenus();
    openPanel(menu);

    menu.querySelector<HTMLElement>('[data-value="oldest"]')!.click();

    expect(menu.querySelector<HTMLElement>('[data-value="oldest"]')!.getAttribute('aria-checked')).toBe('true');
    expect(menu.querySelector<HTMLElement>('[data-value="newest"]')!.getAttribute('aria-checked')).toBe('false');
    expect(document.activeElement).not.toBe(trigger);
  });

  it('closes the menu when a plain item activates', () => {
    const { trigger, menu } = fixture();
    initMenus();
    openPanel(menu);
    Object.defineProperty(menu, 'matches', { value: () => true, configurable: true });

    // jsdom has no hidePopover; the close branch's focus return is the
    // observable proof it ran.
    menu.querySelector<HTMLElement>('[data-value="rename"]')!.click();

    expect(document.activeElement).toBe(trigger);
  });

  it('selects by first-letter typeahead', () => {
    const { menu } = fixture();
    initMenus();
    openPanel(menu);

    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'o', bubbles: true }));

    expect(document.activeElement?.getAttribute('data-value')).toBe('oldest');
  });

  it('emits tlx:select with the item value', () => {
    const { menu } = fixture();
    initMenus();
    openPanel(menu);

    let seen: string | undefined;
    menu.addEventListener('tlx:select', (event) => {
      seen = (event as CustomEvent).detail.value;
    });
    menu.querySelector<HTMLElement>('[data-value="rename"]')!.click();

    expect(seen).toBe('rename');
  });

  it('wires anchor positioning between trigger and panel', () => {
    const { trigger, menu } = fixture();
    initMenus();

    // The name derives from the panel id, so author CSS can place the
    // panel with anchor() without inventing anchor names.
    expect(trigger.style.getPropertyValue('anchor-name')).toBe('--tlx-panel-m');
    expect(menu.style.getPropertyValue('position-anchor')).toBe('--tlx-panel-m');
  });

  it('leaves anchor wiring to the author when either side has one', () => {
    document.body.innerHTML = `
      <button data-tlx-menu-trigger popovertarget="m2" style="anchor-name: --mine">Open</button>
      <div role="menu" id="m2" popover data-tlx-menu style="position-anchor: --mine"></div>
    `;
    initMenus();
    const trigger = document.querySelector<HTMLElement>('[data-tlx-menu-trigger]')!;
    const menu = document.getElementById('m2')!;

    expect(trigger.style.getPropertyValue('anchor-name')).toBe('--mine');
    expect(menu.style.getPropertyValue('position-anchor')).toBe('--mine');
  });
});
