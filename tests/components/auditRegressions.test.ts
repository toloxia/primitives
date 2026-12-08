import { afterEach, describe, expect, it, vi } from 'vitest';

import { initListboxes } from '@primitives/components/listbox';
import { initMenus } from '@primitives/components/menu';
import { initMenubars } from '@primitives/components/menubar';
import { initTabs } from '@primitives/components/tabs';
import { initTrees } from '@primitives/components/tree';
import { initToggleGroups } from '@primitives/components/toggleGroup';
import { initOtp } from '@primitives/components/inputOtp';
import { initComboboxes } from '@primitives/components/combobox';
import { initCalendars } from '@primitives/components/calendar';
import { initToasters } from '@primitives/components/toast';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('regressions: disabled state is a value, not a presence', () => {
  it('navigates to options carrying aria-disabled="false"', () => {
    document.body.innerHTML = `
      <ul role="listbox" data-tlx-listbox aria-label="Pick">
        <li role="option" data-value="a" aria-disabled="false">A</li>
        <li role="option" data-value="b">B</li>
      </ul>
    `;
    const listbox = document.querySelector<HTMLElement>('[role="listbox"]')!;
    initListboxes();

    listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement?.dataset.value).toBe('b');
  });

  it('still skips options carrying aria-disabled="true"', () => {
    document.body.innerHTML = `
      <ul role="listbox" data-tlx-listbox aria-label="Pick">
        <li role="option" data-value="a" aria-disabled="true">A</li>
        <li role="option" data-value="b">B</li>
      </ul>
    `;
    const listbox = document.querySelector<HTMLElement>('[role="listbox"]')!;
    initListboxes();

    listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement?.dataset.value).toBe('b');
  });
});

describe('regressions: tabs', () => {
  it('keeps the selection when a disabled tab is clicked', () => {
    document.body.innerHTML = `
      <div role="tablist" data-tlx-tabs>
        <button role="tab" id="t1" data-value="one" aria-selected="true">First</button>
        <button role="tab" id="t2" data-value="two" aria-disabled="true">Second</button>
      </div>
      <div role="tabpanel" id="t1-panel">One</div>
      <div role="tabpanel" id="t2-panel" hidden>Two</div>
    `;
    initTabs();

    document.getElementById('t2')!.click();

    expect(document.getElementById('t1')!.getAttribute('aria-selected')).toBe('true');
    expect(document.getElementById('t1-panel')!.hasAttribute('hidden')).toBe(false);
  });

  it('suppresses the change event during initial reconciliation', () => {
    document.body.innerHTML = `
      <div role="tablist" data-tlx-tabs>
        <button role="tab" id="t1" aria-selected="true">First</button>
      </div>
      <div role="tabpanel" id="t1-panel">One</div>
    `;
    let fired = 0;
    document.querySelector('[role="tablist"]')!.addEventListener('tlx:change', () => (fired += 1));
    initTabs();

    expect(fired).toBe(0);
  });

  it('swaps arrow directions in RTL', () => {
    document.body.innerHTML = `
      <div role="tablist" data-tlx-tabs style="direction: rtl">
        <button role="tab" id="t1" aria-selected="true">First</button>
        <button role="tab" id="t2">Second</button>
      </div>
      <div role="tabpanel" id="t1-panel">One</div>
      <div role="tabpanel" id="t2-panel" hidden>Two</div>
    `;
    const list = document.querySelector<HTMLElement>('[role="tablist"]')!;
    initTabs();

    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(document.getElementById('t2')!.getAttribute('aria-selected')).toBe('true');
  });
});

describe('regressions: menus', () => {
  it('repeats a first letter to cycle among matches', () => {
    document.body.innerHTML = `
      <button data-tlx-menu-trigger popovertarget="m">Open</button>
      <div role="menu" id="m" popover data-tlx-menu>
        <button role="menuitem" data-value="save">Save</button>
        <button role="menuitem" data-value="save-as">Save as</button>
        <button role="menuitem" data-value="select">Select all</button>
      </div>
    `;
    const menu = document.getElementById('m')!;
    initMenus();
    menu.style.display = 'block';
    Object.defineProperty(menu, 'matches', { value: () => true, configurable: true });
    menu.dispatchEvent(new Event('toggle', { bubbles: true }));
    expect(document.activeElement?.dataset.value).toBe('save');

    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 's', bubbles: true }));
    expect(document.activeElement?.dataset.value).toBe('save');
    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 's', bubbles: true }));
    expect(document.activeElement?.dataset.value).toBe('save-as');
  });

  it('opens a submenu on ArrowRight and lands on its first item', () => {
    document.body.innerHTML = `
      <button data-tlx-menu-trigger popovertarget="m">Open</button>
      <div role="menu" id="m" popover data-tlx-menu>
        <button role="menuitem" data-tlx-submenu="sub" aria-expanded="false">Export</button>
      </div>
      <div role="menu" id="sub" popover data-tlx-menu>
        <button role="menuitem" data-value="pdf">PDF</button>
      </div>
    `;
    const menu = document.getElementById('m')!;
    const sub = document.getElementById('sub')!;
    sub.showPopover = () => { sub.style.display = 'block'; };
    initMenus();

    menu.style.display = 'block';
    Object.defineProperty(menu, 'matches', { value: () => true, configurable: true });
    menu.dispatchEvent(new Event('toggle', { bubbles: true }));

    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

    expect(sub.dataset.tlxNested).toBe('true');
    expect(document.activeElement?.dataset.value).toBe('pdf');
  });

  it('closes a submenu on ArrowLeft back to its trigger item', () => {
    document.body.innerHTML = `
      <button data-tlx-menu-trigger popovertarget="m">Open</button>
      <div role="menu" id="m" popover data-tlx-menu>
        <button role="menuitem" data-tlx-submenu="sub" aria-expanded="false">Export</button>
      </div>
      <div role="menu" id="sub" popover data-tlx-menu>
        <button role="menuitem" data-value="pdf">PDF</button>
      </div>
    `;
    const menu = document.getElementById('m')!;
    const sub = document.getElementById('sub')!;
    initMenus();

    menu.style.display = 'block';
    Object.defineProperty(menu, 'matches', { value: () => true, configurable: true });
    menu.dispatchEvent(new Event('toggle', { bubbles: true }));
    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

    sub.style.display = 'block';
    Object.defineProperty(sub, 'matches', { value: () => true, configurable: true });
    sub.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));

    expect(document.activeElement?.dataset.tlxSubmenu).toBe('sub');
  });
});

describe('regressions: menubar', () => {
  it('opens the focused trigger menu on ArrowDown', () => {
    document.body.innerHTML = `
      <div role="menubar" data-tlx-menubar>
        <button data-tlx-menu-trigger popovertarget="f" aria-haspopup="menu">File</button>
        <button data-tlx-menu-trigger popovertarget="e" aria-haspopup="menu">Edit</button>
      </div>
      <div role="menu" id="f" popover data-tlx-menu><button role="menuitem">New</button></div>
      <div role="menu" id="e" popover data-tlx-menu><button role="menuitem">Undo</button></div>
    `;
    initMenus();
    initMenubars();

    const bar = document.querySelector<HTMLElement>('[role="menubar"]')!;
    const file = document.getElementById('f')!;
    const show = vi.fn();
    file.showPopover = show;
    bar.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));

    expect(show).toHaveBeenCalledTimes(1);
  });
});

describe('regressions: tree', () => {
  function treeFixture(): HTMLElement {
    document.body.innerHTML = `
      <ul role="tree" data-tlx-tree aria-label="Project">
        <li role="treeitem" data-value="src" aria-expanded="false">src
          <ul role="group" hidden><li role="treeitem" data-value="main">main.ts</li></ul>
        </li>
        <li role="treeitem" data-value="readme">README.md</li>
      </ul>
    `;
    return document.querySelector<HTMLElement>('[role="tree"]')!;
  }

  it('pulls focus out of a subtree as it collapses', () => {
    const tree = treeFixture();
    initTrees();

    tree.querySelector<HTMLElement>('[data-value="src"]')!.focus();
    tree.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); // expand
    tree.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); // descend
    expect(document.activeElement?.dataset.value).toBe('main');

    tree.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })); // rise to parent
    expect(document.activeElement?.dataset.value).toBe('src');
    tree.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })); // collapse
    expect(tree.querySelector<HTMLElement>('[role="group"]')!.hasAttribute('hidden')).toBe(true);
    expect(document.activeElement?.dataset.value).toBe('src');
  });

  it('selects with Space even on expandable items, expands with Enter', () => {
    const tree = treeFixture();
    initTrees();

    const src = tree.querySelector<HTMLElement>('[data-value="src"]')!;
    src.focus();
    tree.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    expect(src.getAttribute('aria-selected')).toBe('true');
    expect(src.getAttribute('aria-expanded')).toBe('false');

    tree.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(src.getAttribute('aria-expanded')).toBe('true');
  });

  it('announces Ctrl/Cmd-A selection with tlx:change', () => {
    const tree = treeFixture();
    tree.dataset.tlxMulti = '';
    initTrees();

    const src = tree.querySelector<HTMLElement>('[data-value="src"]')!;
    src.focus();
    tree.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); // expand

    let values: string[] = [];
    tree.addEventListener('tlx:change', (event) => (values = (event as CustomEvent).detail.values));
    tree.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, bubbles: true }));

    expect(values.sort()).toEqual(['main', 'readme', 'src']);
  });
});

describe('regressions: toggle group', () => {
  it('clears the pressed button when data-tlx-allow-none is set', () => {
    document.body.innerHTML = `
      <div role="group" data-tlx-toggle-group data-tlx-allow-none aria-label="View">
        <button type="button" data-tlx-toggle data-value="list" aria-pressed="true">List</button>
        <button type="button" data-tlx-toggle data-value="grid">Grid</button>
      </div>
    `;
    const group = document.querySelector<HTMLElement>('[data-tlx-toggle-group]')!;
    initToggleGroups();

    group.querySelector<HTMLElement>('[data-value="list"]')!.click();

    expect(group.dataset.value).toBe('');
    expect(group.querySelectorAll('[aria-pressed="true"]').length).toBe(0);
  });

  it('holds the pressed state on re-click without allow-none', () => {
    document.body.innerHTML = `
      <div role="group" data-tlx-toggle-group aria-label="View">
        <button type="button" data-tlx-toggle data-value="list" aria-pressed="true">List</button>
      </div>
    `;
    const group = document.querySelector<HTMLElement>('[data-tlx-toggle-group]')!;
    initToggleGroups();

    group.querySelector<HTMLElement>('[data-value="list"]')!.click();

    expect(group.dataset.value).toBe('list');
  });

  it('ignores aria-disabled buttons', () => {
    document.body.innerHTML = `
      <div role="group" data-tlx-toggle-group aria-label="View">
        <button type="button" data-tlx-toggle data-value="list" aria-pressed="true">List</button>
        <button type="button" data-tlx-toggle data-value="grid" aria-disabled="true">Grid</button>
      </div>
    `;
    const group = document.querySelector<HTMLElement>('[data-tlx-toggle-group]')!;
    initToggleGroups();

    group.querySelector<HTMLElement>('[data-value="grid"]')!.click();

    expect(group.dataset.value).toBe('list');
  });
});

describe('regressions: input otp', () => {
  it('rejects non-digit input instead of advancing', () => {
    document.body.innerHTML = `
      <div data-tlx-otp aria-label="Code">
        <input inputmode="numeric" maxlength="1" />
        <input inputmode="numeric" maxlength="1" />
      </div>
    `;
    const inputs = Array.from(document.querySelectorAll<HTMLInputElement>('input'));
    initOtp();

    inputs[0]!.focus();
    inputs[0]!.value = 'a';
    inputs[0]!.dispatchEvent(new Event('input', { bubbles: true }));

    expect(inputs[0]!.value).toBe('');
    expect(document.activeElement).toBe(inputs[0]);
  });
});

describe('regressions: combobox', () => {
  function comboboxFixture(): { input: HTMLInputElement; listbox: HTMLElement } {
    document.body.innerHTML = `
      <div data-tlx-combobox>
        <input role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="l" aria-label="Pick" />
        <ul role="listbox" id="l" popover data-tlx-combobox-list>
          <li role="option" data-value="png">PNG</li>
          <li role="option" data-value="webp">WebP</li>
        </ul>
      </div>
    `;
    return {
      input: document.querySelector<HTMLInputElement>('input')!,
      listbox: document.getElementById('l')!,
    };
  }

  it('does not pick a filtered-out option with Enter', () => {
    const { input, listbox } = comboboxFixture();
    initComboboxes();

    Object.defineProperty(listbox, 'matches', { value: () => true, configurable: true });
    // Highlight WebP, then type a query that hides it.
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    input.value = 'png';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(input.dataset.value).toBeUndefined();
  });

  it('does not open an empty panel on click', () => {
    const { input, listbox } = comboboxFixture();
    initComboboxes();
    const show = vi.fn();
    listbox.showPopover = show;

    input.value = 'zzz';
    input.dispatchEvent(new Event('input', { bubbles: true })); // filters everything out
    input.click();

    expect(show).not.toHaveBeenCalled();
  });
});

describe('regressions: calendar', () => {
  function calendarFixture(): HTMLElement {
    document.body.innerHTML = `
      <div data-tlx-calendar data-value="2026-10-03">
        <button type="button" data-tlx-prev aria-label="Previous month"></button>
        <span data-tlx-month-label></span>
        <button type="button" data-tlx-next aria-label="Next month"></button>
        <table role="grid" data-tlx-grid></table>
      </div>
    `;
    return document.querySelector<HTMLElement>('[data-tlx-calendar]')!;
  }

  it('renders rows with explicit row roles', () => {
    const root = calendarFixture();
    initCalendars();

    expect(root.querySelectorAll('[data-tlx-grid] tr[role="row"]').length).toBeGreaterThan(0);
  });

  it('keeps a tab stop when the selection is in another month', () => {
    const root = calendarFixture();
    initCalendars();

    root.querySelector<HTMLElement>('[data-tlx-next]')!.click(); // November: 10-03 not in grid

    const stop = root.querySelector<HTMLElement>('[data-tlx-grid] [tabindex="0"]');
    expect(stop).not.toBeNull();
    expect(stop!.hasAttribute('data-tlx-outside')).toBe(false);
  });

  it('walks a month with PageDown and keeps the day', () => {
    const root = calendarFixture();
    initCalendars();

    root.querySelector<HTMLElement>('[data-tlx-grid]')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));

    expect(root.dataset.value).toBe('2026-11-03');
    expect(root.querySelector<HTMLElement>('[data-tlx-month-label]')!.textContent).toBe('November 2026');
  });

  it('jumps to the start of the week with Home', () => {
    const root = calendarFixture();
    initCalendars();

    root.querySelector<HTMLElement>('[data-tlx-grid]')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));

    // 2026-10-03 is a Saturday; Monday of that week is 2026-09-28.
    expect(root.dataset.value).toBe('2026-09-28');
  });

  it('defaults the view to the current month when no value is set', () => {
    document.body.innerHTML = `
      <div data-tlx-calendar>
        <span data-tlx-month-label></span>
        <table role="grid" data-tlx-grid></table>
      </div>
    `;
    initCalendars();

    const label = document.querySelector<HTMLElement>('[data-tlx-month-label]')!.textContent ?? '';
    const now = new Date();
    expect(label).toContain(String(now.getFullYear()));
  });
});

describe('regressions: toast removal', () => {
  it('removes the element after the fallback window when no transition runs', () => {
    vi.useFakeTimers();
    try {
      document.body.innerHTML =
        '<div data-tlx-toasts role="region" aria-label="Notifications"></div>';
      initToasters();
      const region = document.querySelector<HTMLElement>('[data-tlx-toasts]')!;

      region.dispatchEvent(
        new CustomEvent('tlx:toast', { detail: { title: 'Saved', duration: 10 } }),
      );
      const toast = region.querySelector<HTMLElement>('[data-tlx-toast]')!;
      vi.advanceTimersByTime(50);
      expect(toast.getAttribute('data-state')).toBe('closed');
      expect(region.contains(toast)).toBe(true); // waiting out the exit window

      vi.advanceTimersByTime(400);
      expect(region.contains(toast)).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('regressions: listbox shift range', () => {
  it('selects the run between the last pick and a shift-click', () => {
    document.body.innerHTML = `
      <ul role="listbox" data-tlx-listbox aria-multiselectable="true" aria-label="Pick">
        <li role="option" data-value="a" aria-selected="true">A</li>
        <li role="option" data-value="b">B</li>
        <li role="option" data-value="c">C</li>
      </ul>
    `;
    const listbox = document.querySelector<HTMLElement>('[role="listbox"]')!;
    initListboxes();

    listbox
      .querySelector<HTMLElement>('[data-value="c"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));

    expect(listbox.dataset.value.split(' ').sort()).toEqual(['a', 'b', 'c']);
  });

  it('moves the roving tab stop to the clicked option', () => {
    document.body.innerHTML = `
      <ul role="listbox" data-tlx-listbox aria-label="Pick">
        <li role="option" data-value="a" aria-selected="true">A</li>
        <li role="option" data-value="b">B</li>
      </ul>
    `;
    const listbox = document.querySelector<HTMLElement>('[role="listbox"]')!;
    initListboxes();

    listbox.querySelector<HTMLElement>('[data-value="b"]')!.click();

    expect(listbox.querySelector<HTMLElement>('[data-value="b"]')!.getAttribute('tabindex')).toBe('0');
    expect(listbox.querySelector<HTMLElement>('[data-value="a"]')!.getAttribute('tabindex')).toBe('-1');
  });
});
