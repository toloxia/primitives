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
  menu.style.display = 'block';
  Object.defineProperty(menu, 'matches', { value: () => true, configurable: true });
  menu.dispatchEvent(new Event('toggle', { bubbles: true }));
}

describe('menu', () => {
  it('binds a trigger when its referenced menu is added later', () => {
    document.body.innerHTML = '<button data-tlx-menu-trigger popovertarget="late-menu">Open</button>';
    const trigger = document.querySelector<HTMLButtonElement>('button')!;
    initMenus();
    const panel = document.createElement('div');
    panel.id = 'late-menu';
    panel.setAttribute('popover', 'auto');
    panel.setAttribute('role', 'menu');
    panel.setAttribute('data-tlx-menu', '');
    let shown = 0;
    panel.showPopover = () => { shown += 1; };
    document.body.append(panel);
    initMenus();

    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));

    expect(shown).toBe(1);
  });

  it('returns focus to a trigger when the panel id contains CSS special characters', () => {
    document.body.innerHTML = '<button data-tlx-menu-trigger>Open</button><div role="menu" popover data-tlx-menu><button role="menuitem">Rename</button></div>';
    const trigger = document.querySelector<HTMLElement>('[data-tlx-menu-trigger]')!;
    const menu = document.querySelector<HTMLElement>('[role="menu"]')!;
    menu.id = 'm"one';
    trigger.setAttribute('popovertarget', menu.id);
    initMenus();
    menu.querySelector<HTMLElement>('[role="menuitem"]')!.click();
    expect(document.activeElement).toBe(trigger);
  });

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

  it('does not activate disabled menu items on click or keyboard', () => {
    const { menu } = fixture();
    const checkbox = menu.querySelector<HTMLElement>('[role="menuitemcheckbox"]')!;
    checkbox.setAttribute('aria-disabled', 'true');
    let selections = 0;
    menu.addEventListener('tlx:select', () => selections++);
    initMenus();

    checkbox.click();
    checkbox.focus();
    checkbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(checkbox.getAttribute('aria-checked')).toBe('false');
    expect(selections).toBe(0);
  });

  it('activates a focused item once with Space', () => {
    const { menu } = fixture();
    const checkbox = menu.querySelector<HTMLElement>('[role="menuitemcheckbox"]')!;
    let selections = 0;
    menu.addEventListener('tlx:select', () => selections++);
    initMenus();
    openPanel(menu);
    checkbox.focus();
    const event = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    checkbox.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(checkbox.getAttribute('aria-checked')).toBe('true');
    expect(selections).toBe(1);
  });

  it('opens a submenu on Space and synchronizes the trigger state', () => {
    document.body.innerHTML = `
      <button data-tlx-menu-trigger popovertarget="root">Open</button>
      <div role="menu" id="root" popover data-tlx-menu>
        <button role="menuitem" data-tlx-submenu="child">Export</button>
      </div>
      <div role="menu" id="child" popover data-tlx-menu>
        <button role="menuitem">PDF</button>
      </div>
    `;
    const trigger = document.querySelector<HTMLButtonElement>('[data-tlx-submenu]')!;
    const panel = document.getElementById('child')!;
    let opened = false;
    panel.showPopover = () => { opened = true; };
    initMenus();
    openPanel(document.getElementById('root')!);
    trigger.focus();
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    expect(opened).toBe(true);
    panel.style.display = 'block';
    Object.defineProperty(panel, 'matches', { value: () => true, configurable: true });
    panel.dispatchEvent(new Event('toggle'));
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });

  it('does not open a disabled submenu on pointer movement', () => {
    document.body.innerHTML = `<div role="menu" data-tlx-menu><button role="menuitem" aria-disabled="true" data-tlx-submenu="child">Export</button><div role="menu" id="child" popover data-tlx-menu></div></div>`;
    const panel = document.getElementById('child')!;
    let opened = false;
    panel.showPopover = () => { opened = true; };
    initMenus();
    document.querySelector('[data-tlx-submenu]')!.dispatchEvent(new Event('pointermove', { bubbles: true }));
    expect(opened).toBe(false);
  });

  it('activates an item in a nested menu only once', () => {
    document.body.innerHTML = `
      <div role="menu" id="root" popover data-tlx-menu>
        <button role="menuitem" data-tlx-submenu="child">Export</button>
        <div role="menu" id="child" popover data-tlx-menu>
          <button role="menuitemcheckbox" aria-checked="false">Grid</button>
        </div>
      </div>
    `;
    const root = document.getElementById('root')!;
    const item = document.querySelector<HTMLElement>('[role="menuitemcheckbox"]')!;
    let selections = 0;
    root.addEventListener('tlx:select', () => selections++);
    initMenus();
    item.click();
    expect(item.getAttribute('aria-checked')).toBe('true');
    expect(selections).toBe(1);
  });

  it('initializes a menu passed as the root', () => {
    const { menu } = fixture();
    initMenus(menu);
    const checkbox = menu.querySelector<HTMLElement>('[role="menuitemcheckbox"]')!;
    checkbox.click();
    expect(checkbox.getAttribute('aria-checked')).toBe('true');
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
    menu.style.display = 'block';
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
