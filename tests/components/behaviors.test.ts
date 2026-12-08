import { describe, expect, it } from 'vitest';

import { initResizables } from '@primitives/components/resizable';
import { initFileFields } from '@primitives/components/fileField';
import { initContextMenus } from '@primitives/components/contextMenu';
import { initMenubars } from '@primitives/components/menubar';
import { initAccordions } from '@primitives/components/accordion';
import { initNavigationMenus } from '@primitives/components/navigationMenu';

describe('resizable', () => {
  function fixture(): { container: HTMLElement; panel: HTMLElement; handle: HTMLElement } {
    document.body.innerHTML = `
      <div data-tlx-resizable>
        <div data-tlx-panel style="width: 240px">Sidebar</div>
        <div role="separator" tabindex="0" data-tlx-handle
             aria-orientation="vertical" aria-label="Resize"
             aria-valuemin="160" aria-valuemax="480"></div>
        <div data-tlx-panel>Editor</div>
      </div>
    `;
    const container = document.querySelector<HTMLElement>('[data-tlx-resizable]')!;
    return {
      container,
      panel: container.querySelector<HTMLElement>('[data-tlx-panel]')!,
      handle: container.querySelector<HTMLElement>('[data-tlx-handle]')!,
    };
  }

  it('resizes with arrow keys and clamps to the min', () => {
    const { container, panel } = fixture();
    // jsdom lays nothing out: track the size the stylesheet sets.
    Object.defineProperty(panel, 'offsetWidth', {
      get: () => Number.parseFloat(panel.style.width || '240'),
      configurable: true,
    });
    initResizables();

    const handle = container.querySelector<HTMLElement>('[data-tlx-handle]')!;
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(panel.style.width).toBe('256px');
    expect(handle.getAttribute('aria-valuenow')).toBe('256');

    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(panel.style.width).toBe('208px');
  });

  it('does not resize a horizontal split on vertical arrow keys', () => {
    const { panel, handle } = fixture();
    Object.defineProperty(panel, 'offsetWidth', { get: () => Number.parseFloat(panel.style.width) });
    initResizables();
    const event = new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true });
    handle.dispatchEvent(event);
    expect(panel.style.width).toBe('240px');
    expect(event.defaultPrevented).toBe(false);
  });

  it('clears drag state if pointer capture is lost', () => {
    const { handle } = fixture();
    handle.setPointerCapture = () => undefined;
    initResizables();
    handle.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, isPrimary: true, clientX: 240 }));
    handle.dispatchEvent(new PointerEvent('lostpointercapture', { pointerId: 1 }));
    expect(handle.hasAttribute('data-state')).toBe(false);
  });

  it('resizes the dragged panel from its own initial size', () => {
    document.body.innerHTML = '<div data-tlx-resizable><div style="width: 200px"></div><div data-tlx-handle></div><div style="width: 150px"></div><div data-tlx-handle></div><div></div></div>';
    const handles = document.querySelectorAll<HTMLElement>('[data-tlx-handle]');
    const handle = handles[1]!;
    const panel = handle.previousElementSibling as HTMLElement;
    Object.defineProperty(panel, 'offsetWidth', { get: () => Number.parseFloat(panel.style.width) });
    handle.setPointerCapture = () => undefined;
    initResizables();
    handle.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 7, isPrimary: true, clientX: 350, bubbles: true }));
    handle.dispatchEvent(new PointerEvent('pointermove', { pointerId: 7, clientX: 370, bubbles: true }));
    expect(panel.style.width).toBe('170px');
  });

  it('marks dragging state across pointer events', () => {
    const { container, panel } = fixture();
    const handle = container.querySelector<HTMLElement>('[data-tlx-handle]')!;
    handle.setPointerCapture = () => undefined; // jsdom has no pointer capture
    Object.defineProperty(panel, 'offsetWidth', { get: () => Number.parseFloat(panel.style.width || '240') });
    // The drag tracks the pointer against the container's box; jsdom lays
    // nothing out, so seed the rect a layout engine would produce.
    container.getBoundingClientRect = () =>
      ({ left: 0, top: 0, right: 600, bottom: 200, width: 600, height: 200, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    initResizables();

    const down = new PointerEvent('pointerdown', { pointerId: 1, isPrimary: true, clientX: 240, bubbles: true });
    handle.dispatchEvent(down);
    expect(handle.getAttribute('data-state')).toBe('dragging');

    handle.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: 320, bubbles: true }));
    expect(panel.style.width).toBe('320px');

    handle.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientX: 320, bubbles: true }));
    expect(handle.hasAttribute('data-state')).toBe(false);
  });
});

describe('file field', () => {
  it('forwards dropzone activation to the input', () => {
    document.body.innerHTML = `
      <div data-tlx-file-field>
        <input type="file" name="attachment" />
        <button type="button" data-tlx-dropzone>Drop files</button>
      </div>
    `;
    initFileFields();

    let clicked = 0;
    const input = document.querySelector<HTMLInputElement>('input')!;
    input.click = () => (clicked += 1);
    document.querySelector<HTMLElement>('[data-tlx-dropzone]')!.click();

    expect(clicked).toBe(1);
  });

  it('marks dragover state and clears it on leave', () => {
    document.body.innerHTML = `
      <div data-tlx-file-field>
        <input type="file" />
        <button type="button" data-tlx-dropzone>Drop files</button>
      </div>
    `;
    initFileFields();

    const dropzone = document.querySelector<HTMLElement>('[data-tlx-dropzone]')!;
    dropzone.dispatchEvent(new Event('dragover'));
    expect(dropzone.getAttribute('data-state')).toBe('dragover');

    dropzone.dispatchEvent(new Event('dragleave'));
    expect(dropzone.hasAttribute('data-state')).toBe(false);
  });
});

describe('context menu', () => {
  it('binds when its referenced panel is added after the region', () => {
    document.body.innerHTML = '<div data-tlx-context-menu="late-menu">Row</div>';
    const region = document.querySelector<HTMLElement>('[data-tlx-context-menu]')!;
    initContextMenus();

    const panel = document.createElement('div');
    panel.id = 'late-menu';
    panel.setAttribute('popover', 'auto');
    let shown = 0;
    panel.showPopover = () => { shown += 1; };
    document.body.append(panel);
    initContextMenus();
    region.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));

    expect(shown).toBe(1);
  });

  it('shows the panel at the pointer on contextmenu', () => {
    document.body.innerHTML = `
      <div data-tlx-context-menu="cm">Row</div>
      <div role="menu" id="cm" popover data-tlx-menu>
        <button role="menuitem">Duplicate</button>
      </div>
    `;
    initContextMenus();

    const region = document.querySelector<HTMLElement>('[data-tlx-context-menu]')!;
    const panel = document.getElementById('cm')!;
    let shown = 0;
    panel.showPopover = () => (shown += 1);

    region.dispatchEvent(new MouseEvent('contextmenu', { clientX: 42, clientY: 18, bubbles: true, cancelable: true }));

    expect(shown).toBe(1);
    expect(panel.style.getPropertyValue('--tlx-context-x')).toBe('42px');
    expect(panel.style.getPropertyValue('--tlx-context-y')).toBe('18px');
  });
});

describe('menubar', () => {
  it('roves the triggers with arrow keys', () => {
    document.body.innerHTML = `
      <div role="menubar" data-tlx-menubar>
        <button data-tlx-menu-trigger popovertarget="f" aria-haspopup="menu">File</button>
        <button data-tlx-menu-trigger popovertarget="e" aria-haspopup="menu">Edit</button>
      </div>
    `;
    initMenubars();

    const bar = document.querySelector<HTMLElement>('[role="menubar"]')!;
    bar.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

    expect(document.activeElement?.textContent).toBe('Edit');
  });
});

describe('menubar direction', () => {
  it('reverses horizontal navigation in right-to-left layouts', () => {
    document.body.innerHTML = `
      <div role="menubar" data-tlx-menubar style="direction: rtl">
        <button data-tlx-menu-trigger>File</button>
        <button data-tlx-menu-trigger>Edit</button>
        <button data-tlx-menu-trigger>View</button>
      </div>
    `;
    initMenubars();
    document.querySelector('[role="menubar"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(document.activeElement?.textContent).toBe('Edit');
  });
});

describe('accordion', () => {
  it('closes the other members when one opens in single mode', () => {
    document.body.innerHTML = `
      <div data-tlx-accordion data-tlx-type="single">
        <details name="a" open><summary>One</summary><p>1</p></details>
        <details name="a"><summary>Two</summary><p>2</p></details>
      </div>
    `;
    initAccordions();

    const group = document.querySelector<HTMLElement>('[data-tlx-accordion]')!;
    const items = Array.from(group.querySelectorAll<HTMLDetailsElement>('details'));
    items[1]!.open = true;
    items[1]!.dispatchEvent(new Event('toggle'));

    expect(items[0]!.open).toBe(false);
    expect(items[1]!.open).toBe(true);
  });

  it('keeps nested accordion selections independent from the parent group', () => {
    document.body.innerHTML = `
      <div data-tlx-accordion>
        <details id="outer" open><summary>Outer</summary>
          <div data-tlx-accordion>
            <details id="inner-one" open><summary>One</summary></details>
            <details id="inner-two"><summary>Two</summary></details>
          </div>
        </details>
        <details id="other"><summary>Other</summary></details>
      </div>
    `;
    initAccordions();
    const second = document.getElementById('inner-two') as HTMLDetailsElement;
    second.open = true;
    second.dispatchEvent(new Event('toggle'));
    expect((document.getElementById('outer') as HTMLDetailsElement).open).toBe(true);
    expect((document.getElementById('inner-one') as HTMLDetailsElement).open).toBe(false);
    expect(second.open).toBe(true);
  });

  it('leaves members independent in multiple mode', () => {
    document.body.innerHTML = `
      <div data-tlx-accordion data-tlx-type="multiple">
        <details open><summary>One</summary><p>1</p></details>
        <details><summary>Two</summary><p>2</p></details>
      </div>
    `;
    initAccordions();

    const group = document.querySelector<HTMLElement>('[data-tlx-accordion]')!;
    const items = Array.from(group.querySelectorAll<HTMLDetailsElement>('details'));
    items[1]!.open = true;
    items[1]!.dispatchEvent(new Event('toggle'));

    expect(items[0]!.open).toBe(true);
  });
});

describe('navigation menu', () => {
  it('shows the panel when the trigger is focused', () => {
    document.body.innerHTML = `
      <ul role="menubar" data-tlx-navigation-menu>
        <li>
          <a href="/p" data-tlx-nav-trigger popovertarget="np" aria-expanded="false">Products</a>
          <div id="np" popover><a href="/p/1">One</a></div>
        </li>
      </ul>
    `;
    initNavigationMenus();

    const panel = document.getElementById('np')!;
    let shown = 0;
    panel.showPopover = () => {
      shown += 1;
      // Real engines fire toggle after showPopover; mirror that here.
      Object.defineProperty(panel, 'matches', { value: () => true, configurable: true });
      panel.dispatchEvent(new Event('toggle', { bubbles: true }));
    };

    document.querySelector<HTMLElement>('[data-tlx-nav-trigger]')!
      .dispatchEvent(new Event('focus'));

    expect(shown).toBe(1);
    expect(panel.getAttribute('data-state')).toBe('open');
  });
});
