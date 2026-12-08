import { describe, expect, it } from 'vitest';

import { initDrawers } from '@primitives/components/drawer';

describe('drawer', () => {
  it('opens a drawer whose id contains CSS special characters', () => {
    document.body.innerHTML = '<button data-tlx-drawer-open>Open</button><tlx-drawer><p>Content</p></tlx-drawer>';
    const trigger = document.querySelector<HTMLButtonElement>('button')!;
    const host = document.querySelector<HTMLElement>('tlx-drawer')!;
    host.id = 'drawer"quoted';
    trigger.setAttribute('data-tlx-drawer-open', host.id);
    initDrawers();
    trigger.click();
    expect(host.querySelector('dialog')!.open).toBe(true);
  });

  it('keeps the drawer open when clicking the panel surface and closes on the backdrop', () => {
    document.body.innerHTML = '<tlx-drawer open><p>Content</p></tlx-drawer>';
    initDrawers();
    const dialog = document.querySelector('dialog')!;
    dialog.getBoundingClientRect = () => ({ left: 100, right: 300, top: 100, bottom: 300, width: 200, height: 200, x: 100, y: 100, toJSON: () => ({}) });
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 200, clientY: 200 }));
    expect(dialog.open).toBe(true);
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 50, clientY: 50 }));
    expect(dialog.open).toBe(false);
  });
  it('distinguishes panel surface clicks from backdrop clicks', () => {
    document.body.innerHTML = '<tlx-drawer open><p>Content</p></tlx-drawer>';
    initDrawers();
    const dialog = document.querySelector('dialog')!;
    dialog.getBoundingClientRect = () => ({ left: 100, right: 300, top: 100, bottom: 300, width: 200, height: 200, x: 100, y: 100, toJSON: () => ({}) });
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 200, clientY: 200 }));
    expect(dialog.open).toBe(true);
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 50, clientY: 50 }));
    expect(dialog.open).toBe(false);
  });
  it('builds a dialog from the host content and carries the label', () => {
    document.body.innerHTML =
      '<tlx-drawer id="raw-drawer" aria-label="Filters"><p>Content</p></tlx-drawer>';
    initDrawers();

    const host = document.querySelector('tlx-drawer')!;
    const dialog = host.querySelector('dialog')!;
    expect(dialog).not.toBeNull();
    expect(dialog.getAttribute('aria-label')).toBe('Filters');
    expect(dialog.querySelector('p')!.textContent).toBe('Content');
    expect(host.getAttribute('side')).toBe('right');
    expect(host.getAttribute('data-state')).toBe('closed');
  });

  it('opens via the host open attribute (showModal) and mirrors state', async () => {
    document.body.innerHTML = '<tlx-drawer><p>Content</p></tlx-drawer>';
    initDrawers();

    const host = document.querySelector('tlx-drawer')!;
    host.setAttribute('open', '');
    // The attribute observer delivers as a microtask.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(host.querySelector('dialog')!.open).toBe(true);
    expect(host.getAttribute('data-state')).toBe('open');
  });

  it('a data-tlx-drawer-close button closes and syncs the host', () => {
    document.body.innerHTML =
      '<tlx-drawer open><p>Content</p><button data-tlx-drawer-close>Close</button></tlx-drawer>';
    initDrawers();
    // Authored open: the drawer starts modal-open.

    const host = document.querySelector('tlx-drawer')!;
    expect(host.querySelector('dialog')!.open).toBe(true);
    host.querySelector<HTMLButtonElement>('[data-tlx-drawer-close]')!.click();
    expect(host.querySelector('dialog')!.open).toBe(false);
    expect(host.getAttribute('data-state')).toBe('closed');
    expect(host.hasAttribute('open')).toBe(false);
  });

  it('a data-tlx-drawer-open button opens the drawer by id', () => {
    document.body.innerHTML =
      '<button data-tlx-drawer-open="cart">Cart</button><tlx-drawer id="cart"><p>Items</p></tlx-drawer>';
    initDrawers();

    document.querySelector<HTMLButtonElement>('[data-tlx-drawer-open]')!.click();
    const host = document.querySelector('tlx-drawer')!;
    expect(host.querySelector('dialog')!.open).toBe(true);
    expect(host.getAttribute('data-state')).toBe('open');
  });

  it('is idempotent: re-binding keeps one dialog', () => {
    document.body.innerHTML = '<tlx-drawer><p>Content</p></tlx-drawer>';
    initDrawers();
    initDrawers();
    expect(document.querySelectorAll('tlx-drawer dialog').length).toBe(1);
  });
});
