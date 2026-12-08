import { afterEach, describe, expect, it, vi } from 'vitest';

import { initTlxElements } from '@primitives/elements/bind';
import { initAccordions } from '@primitives/components/accordion';
import { initCalendars } from '@primitives/components/calendar';
import { initComboboxes } from '@primitives/components/combobox';
import { initContextMenus } from '@primitives/components/contextMenu';
import { initDatePickers } from '@primitives/components/datePicker';
import { initFileFields } from '@primitives/components/fileField';
import { initListboxes } from '@primitives/components/listbox';
import { initMenus } from '@primitives/components/menu';
import { initMenubars } from '@primitives/components/menubar';
import { initNavigationMenus } from '@primitives/components/navigationMenu';
import { initOtp } from '@primitives/components/inputOtp';
import { initResizables } from '@primitives/components/resizable';
import { initToasters, createToaster } from '@primitives/components/toast';
import { initToggles } from '@primitives/components/toggle';
import { initToggleGroups } from '@primitives/components/toggleGroup';
import { initTrees } from '@primitives/components/tree';
import { initTabs } from '@primitives/components/tabs';

/** jsdom has no popover engine: fake the open state, then fire the toggle. */
function openPanel(panel: HTMLElement): void {
  panel.style.display = 'block';
  Object.defineProperty(panel, 'matches', { value: () => true, configurable: true });
  panel.dispatchEvent(new Event('toggle', { bubbles: true }));
}

function press(element: HTMLElement, key: string): void {
  element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
}

describe('tlx-* authoring surface activates the family behaviors', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('accordion: single mode closes the other members', () => {
    document.body.innerHTML = `
      <tlx-accordion data-tlx-type="single">
        <details name="a" open><summary>One</summary><p>1</p></details>
        <details name="a"><summary>Two</summary><p>2</p></details>
      </tlx-accordion>
    `;
    initTlxElements();
    initAccordions();

    const items = Array.from(document.querySelectorAll<HTMLDetailsElement>('details'));
    items[1]!.open = true;
    items[1]!.dispatchEvent(new Event('toggle'));

    expect(items[0]!.open).toBe(false);
    expect(items[1]!.open).toBe(true);
  });

  it('tabs: arrows move selection across native button triggers and panels swap', () => {
    document.body.innerHTML = `
      <tlx-tabs>
        <button role="tab" id="t1" aria-selected="true">First</button>
        <button role="tab" id="t2">Second</button>
      </tlx-tabs>
      <tlx-tab-panel aria-labelledby="t1">one</tlx-tab-panel>
      <tlx-tab-panel aria-labelledby="t2" hidden>two</tlx-tab-panel>
    `;
    initTlxElements();
    initTabs();

    const t1 = document.getElementById('t1')!;
    const t2 = document.getElementById('t2')!;
    t1.focus();
    press(t1, 'ArrowRight');

    expect(t2.getAttribute('aria-selected')).toBe('true');
    expect(t2.getAttribute('tabindex')).toBe('0');
    expect(document.querySelector('[aria-labelledby="t2"]')!.hasAttribute('hidden')).toBe(false);
    expect(document.querySelector('[aria-labelledby="t1"]')!.hasAttribute('hidden')).toBe(true);
  });

  it('menu: element items bind, open focuses the first one, state syncs', () => {
    document.body.innerHTML = `
      <button data-tlx-menu-trigger popovertarget="m">Open</button>
      <tlx-menu id="m" popover aria-label="Actions">
        <tlx-menu-item data-value="rename">Rename</tlx-menu-item>
        <tlx-menu-checkbox-item data-value="grid" aria-checked="false">Grid</tlx-menu-checkbox-item>
      </tlx-menu>
    `;
    initTlxElements();
    initMenus();

    const menu = document.getElementById('m')!;
    openPanel(menu);

    expect(menu.getAttribute('role')).toBe('menu');
    expect(menu.getAttribute('data-state')).toBe('open');
    expect(document.activeElement?.textContent).toBe('Rename');
  });

  it('menubar: element bar roves its native triggers', () => {
    document.body.innerHTML = `
      <tlx-menubar>
        <button data-tlx-menu-trigger popovertarget="file">File</button>
        <button data-tlx-menu-trigger popovertarget="edit">Edit</button>
      </tlx-menubar>
    `;
    initTlxElements();
    initMenubars();

    const triggers = document.querySelectorAll('button');
    expect(triggers[0]!.getAttribute('tabindex')).toBe('0');
    expect(triggers[1]!.getAttribute('tabindex')).toBe('-1');

    triggers[0]!.focus();
    press(triggers[0]!, 'ArrowRight');
    expect(document.activeElement).toBe(triggers[1]);
  });

  it('navigation-menu: element bar syncs trigger state with its panel', () => {
    document.body.innerHTML = `
      <tlx-navigation-menu>
        <a href="/products" data-tlx-nav-trigger popovertarget="products">Products</a>
        <div id="products" popover>Atlas</div>
      </tlx-navigation-menu>
    `;
    initTlxElements();
    initNavigationMenus();

    openPanel(document.getElementById('products')!);
    expect(document.querySelector('[data-tlx-nav-trigger]')!.getAttribute('data-state')).toBe('open');
  });

  it('context-menu: element menu panel receives the pointer position', () => {
    document.body.innerHTML = `
      <div data-tlx-context-menu="rowMenu">Row</div>
      <tlx-menu id="rowMenu" popover aria-label="Row actions">
        <tlx-menu-item>Duplicate</tlx-menu-item>
      </tlx-menu>
    `;
    initTlxElements();
    initContextMenus();

    document.querySelector('[data-tlx-context-menu]')!
      .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));

    const panel = document.getElementById('rowMenu')!;
    expect(panel.hasAttribute('data-tlx-context-position')).toBe(true);
  });

  it('listbox: element options select exclusively and mirror data-value', () => {
    document.body.innerHTML = `
      <tlx-listbox aria-label="Format">
        <tlx-option data-value="png" aria-selected="true">PNG</tlx-option>
        <tlx-option data-value="webp">WebP</tlx-option>
      </tlx-listbox>
    `;
    initTlxElements();
    initListboxes();

    const listbox = document.querySelector('tlx-listbox')!;
    const webp = document.querySelector('tlx-option[data-value="webp"]')!;
    webp.click();

    expect(webp.getAttribute('role')).toBe('option');
    expect(listbox.dataset.value).toBe('webp');
    expect(webp.getAttribute('aria-selected')).toBe('true');
    expect(document.querySelector('tlx-option[data-value="png"]')!.getAttribute('aria-selected')).toBe('false');
  });

  it('combobox: typing filters element options', () => {
    document.body.innerHTML = `
      <tlx-combobox>
        <input role="combobox" aria-controls="opts" popovertarget="opts" aria-label="Format" />
        <tlx-listbox id="opts" popover>
          <tlx-option data-value="png">PNG</tlx-option>
          <tlx-option data-value="webp">WebP</tlx-option>
        </tlx-listbox>
      </tlx-combobox>
    `;
    initTlxElements();
    initComboboxes();

    const input = document.querySelector('input')!;
    input.value = 'we';
    input.dispatchEvent(new Event('input', { bubbles: true }));

    const [png, webp] = Array.from(document.querySelectorAll('tlx-option'));
    expect(png!.hasAttribute('hidden')).toBe(true);
    expect(webp!.hasAttribute('hidden')).toBe(false);
  });

  it('tree: element items expand, collapse, and select', () => {
    document.body.innerHTML = `
      <tlx-tree aria-label="Project">
        <tlx-tree-item value="src" aria-expanded="false">
          src
          <tlx-tree-group hidden>
            <tlx-tree-item value="main">main.ts</tlx-tree-item>
          </tlx-tree-group>
        </tlx-tree-item>
        <tlx-tree-item value="readme">README.md</tlx-tree-item>
      </tlx-tree>
    `;
    initTlxElements();
    initTrees();

    const tree = document.querySelector('tlx-tree')!;
    const src = tree.querySelector<HTMLElement>('[value="src"]')!;
    src.focus();
    press(src, 'ArrowRight');
    expect(src.getAttribute('aria-expanded')).toBe('true');
    expect(tree.querySelector('tlx-tree-group')!.hasAttribute('hidden')).toBe(false);

    tree.querySelector<HTMLElement>('[value="readme"]')!.click();
    expect(tree.dataset.value).toBe('readme');
  });

  it('toggle-group: element group manages native button presses', () => {
    document.body.innerHTML = `
      <tlx-toggle-group aria-label="View">
        <button data-tlx-toggle data-value="list" aria-pressed="true">List</button>
        <button data-tlx-toggle data-value="grid">Grid</button>
      </tlx-toggle-group>
    `;
    initTlxElements();
    initToggleGroups();

    const group = document.querySelector('tlx-toggle-group')!;
    (group.querySelector('[data-value="grid"]') as HTMLElement).click();

    expect(group.getAttribute('role')).toBe('group');
    expect(group.dataset.value).toBe('grid');
    expect(group.querySelector('[data-value="grid"]')!.getAttribute('aria-pressed')).toBe('true');
    expect(group.querySelector('[data-value="list"]')!.getAttribute('aria-pressed')).toBe('false');
  });

  it('resizable: element handle drives the same keyboard path as the attribute tier', () => {
    document.body.innerHTML = `
      <tlx-resizable data-tlx-direction="horizontal">
        <div data-tlx-panel id="side" style="width: 240px">Sidebar</div>
        <tlx-resize-handle tabindex="0" aria-orientation="vertical" aria-controls="side"
          aria-label="Resize" aria-valuenow="240" aria-valuemin="160" aria-valuemax="480"></tlx-resize-handle>
        <div data-tlx-panel>Editor</div>
      </tlx-resizable>
    `;
    initTlxElements();
    initResizables();

    const handle = document.querySelector('tlx-resize-handle')!;
    expect(handle.getAttribute('role')).toBe('separator');
    // jsdom rects are zero-sized, so the resize clamps to the min — the
    // same clamp path the data-tlx-handle tier exercises in behaviors.test.
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

    expect(handle.getAttribute('aria-valuenow')).toBe('160');
  });

  it('calendar: element container renders the month grid', () => {
    document.body.innerHTML = `
      <tlx-calendar data-value="2026-10-03" aria-label="Calendar">
        <button type="button" data-tlx-prev aria-label="Previous month">‹</button>
        <span data-tlx-month-label>October 2026</span>
        <button type="button" data-tlx-next aria-label="Next month">›</button>
        <table role="grid" data-tlx-grid>
          <thead><tr><th>M</th><th>T</th><th>W</th><th>T</th><th>F</th><th>S</th><th>S</th></tr></thead>
        </table>
      </tlx-calendar>
    `;
    initTlxElements();
    initCalendars();

    const cells = document.querySelectorAll('[data-tlx-date]');
    expect(cells.length).toBeGreaterThanOrEqual(28);
    expect(document.querySelector('[aria-selected="true"]')!.getAttribute('data-tlx-date')).toBe('2026-10-03');
  });

  it('date-picker: typing a valid date selects it on the element calendar', () => {
    document.body.innerHTML = `
      <tlx-date-picker>
        <input type="text" inputmode="numeric" placeholder="YYYY-MM-DD" aria-label="Date" />
        <div popover>
          <tlx-calendar data-value="2026-10-03">
            <button type="button" data-tlx-prev aria-label="Previous month">‹</button>
            <span data-tlx-month-label>October 2026</span>
            <button type="button" data-tlx-next aria-label="Next month">›</button>
            <table role="grid" data-tlx-grid>
              <thead><tr><th>M</th><th>T</th><th>W</th><th>T</th><th>F</th><th>S</th><th>S</th></tr></thead>
            </table>
          </tlx-calendar>
        </div>
      </tlx-date-picker>
    `;
    initTlxElements();
    const changed: string[] = [];
    document.querySelector('tlx-date-picker')!
      .addEventListener('tlx:change', (event) => changed.push((event as CustomEvent).detail.value));
    initCalendars();
    initDatePickers();

    const input = document.querySelector('input')!;
    input.value = '2026-10-12';
    input.dispatchEvent(new Event('change', { bubbles: true }));

    expect(changed).toEqual(['2026-10-12']);
    expect(document.querySelector('tlx-calendar')!.dataset.value).toBe('2026-10-12');
  });

  it('otp: element container advances through its fields', () => {
    document.body.innerHTML = `
      <tlx-otp aria-label="Verification code">
        <input inputmode="numeric" maxlength="1" autocomplete="one-time-code" />
        <input inputmode="numeric" maxlength="1" />
        <input inputmode="numeric" maxlength="1" />
      </tlx-otp>
    `;
    initTlxElements();
    initOtp();

    const inputs = document.querySelectorAll<HTMLInputElement>('input');
    inputs[0]!.value = '4';
    inputs[0]!.dispatchEvent(new Event('input', { bubbles: true }));

    expect(document.activeElement).toBe(inputs[1]);
    expect(document.querySelector('tlx-otp')!.dataset.value).toBe('4');
  });

  it('file-field: element dropzone forwards clicks to the input', () => {
    document.body.innerHTML = `
      <tlx-file-field>
        <input type="file" name="attachment" />
        <button type="button" data-tlx-dropzone>Drop files or click to browse</button>
      </tlx-file-field>
    `;
    initTlxElements();
    initFileFields();

    const input = document.querySelector('input[type="file"]')!;
    const click = vi.spyOn(input, 'click').mockImplementation(() => {});
    (document.querySelector('[data-tlx-dropzone]') as HTMLElement).click();

    expect(click).toHaveBeenCalledOnce();
  });

  it('toasts: element region renders toasts from createToaster', () => {
    document.body.innerHTML = '<tlx-toasts role="region" aria-label="Notifications"></tlx-toasts>';
    initTlxElements();
    initToasters();

    const region = document.querySelector('tlx-toasts')!;
    const toaster = createToaster({ region: region as HTMLElement });
    toaster.show({ title: 'Saved' });

    const toast = region.querySelector('[data-tlx-toast]')!;
    expect(toast.getAttribute('data-state')).toBe('open');
    // The card carries no role: the region's announce() call is the single
    // live-region source, and marking the card too would announce twice.
    expect(toast.hasAttribute('data-tlx-toast')).toBe(true);
    expect(region.getAttribute('role')).toBe('region');
  });
});

describe('tlx-button stands in for native parts inside composites', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('tabs: roving lands on the real button, so one tab stop survives', () => {
    document.body.innerHTML = `
      <tlx-tabs>
        <tlx-button role="tab" data-panel="p1" aria-selected="true">First</tlx-button>
        <tlx-button role="tab" data-panel="p2">Second</tlx-button>
      </tlx-tabs>
      <tlx-tab-panel id="p1">one</tlx-tab-panel>
      <tlx-tab-panel id="p2" hidden>two</tlx-tab-panel>
    `;
    initTlxElements();
    initTabs();

    const hosts = Array.from(document.querySelectorAll('tlx-tabs tlx-button'));
    const tabs = hosts.map((host) => host.querySelector('button')!);

    // The host is chrome: never a tab stop the container did not choose.
    for (const host of hosts) expect(host.hasAttribute('tabindex')).toBe(false);
    expect(tabs.map((tab) => tab.getAttribute('tabindex'))).toEqual(['0', '-1']);

    tabs[0]!.focus();
    press(tabs[0]!, 'ArrowRight');

    expect(tabs[1]!.getAttribute('aria-selected')).toBe('true');
    expect(tabs[1]!.getAttribute('tabindex')).toBe('0');
    expect(document.getElementById('p2')!.hasAttribute('hidden')).toBe(false);
    expect(document.getElementById('p1')!.hasAttribute('hidden')).toBe(true);
    expect(tabs[0]!.getAttribute('aria-controls')).toBe('p1');
  });

  it('menubar: tlx-button triggers keep exactly one tab stop', () => {
    document.body.innerHTML = `
      <tlx-menubar aria-label="File">
        <tlx-button data-tlx-menu-trigger popovertarget="m1">File</tlx-button>
        <tlx-button data-tlx-menu-trigger popovertarget="m2">Edit</tlx-button>
      </tlx-menubar>
      <tlx-menu id="m1" popover aria-label="File"><tlx-menu-item>New</tlx-menu-item></tlx-menu>
      <tlx-menu id="m2" popover aria-label="Edit"><tlx-menu-item>Cut</tlx-menu-item></tlx-menu>
    `;
    initTlxElements();
    initMenus();
    initMenubars();

    const triggers = Array.from(document.querySelectorAll('tlx-menubar tlx-button')).map(
      (host) => host.querySelector('button')!,
    );
    expect(triggers.map((trigger) => trigger.getAttribute('tabindex'))).toEqual(['0', '-1']);
    for (const trigger of triggers) {
      expect(trigger.getAttribute('aria-haspopup')).toBeNull();
      expect(trigger.parentElement!.hasAttribute('data-tlx-menu-trigger')).toBe(false);
    }
  });

  it('toggle: aria-pressed lands on the button assistive tech reads', () => {
    document.body.innerHTML = '<tlx-button data-tlx-toggle aria-pressed="false">Bold</tlx-button>';
    initTlxElements();
    initToggles();

    const host = document.querySelector('tlx-button')!;
    const button = host.querySelector('button')!;
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(button.hasAttribute('data-tlx-toggle')).toBe(true);
    expect(host.hasAttribute('data-tlx-toggle')).toBe(false);

    host.click(); // the whole host is the hit target
    expect(button.getAttribute('aria-pressed')).toBe('true');
  });

  it('menu trigger: popovertarget stays native and expansion follows the control', () => {
    document.body.innerHTML = `
      <tlx-button data-tlx-menu-trigger popovertarget="m" aria-haspopup="menu">Actions</tlx-button>
      <tlx-menu id="m" popover aria-label="Actions">
        <tlx-menu-item data-value="rename">Rename</tlx-menu-item>
      </tlx-menu>
    `;
    initTlxElements();
    initMenus();

    const button = document.querySelector('tlx-button button')!;
    expect(button.getAttribute('popovertarget')).toBe('m');
    expect(button.hasAttribute('data-tlx-menu-trigger')).toBe(true);

    openPanel(document.getElementById('m')!);
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });
});
