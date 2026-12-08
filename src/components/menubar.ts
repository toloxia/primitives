import { queryIncludingRoot } from '../internal/query.ts';

/**
 * Menubar: a horizontal `[role="menubar"]` of menu triggers with roving
 * focus and Left/Right traversal, opening each trigger's menu on
 * Enter/Space/Down. The menus themselves are ordinary `data-tlx-menu`
 * panels handled by the menu module.
 *
 * Markup contract:
 *
 * ```html
 * <tlx-menubar aria-label="Application">
 *   <tlx-menubar-trigger popovertarget="file" aria-haspopup="menu">File</tlx-menubar-trigger>
 *   <tlx-menubar-trigger popovertarget="edit" aria-haspopup="menu">Edit</tlx-menubar-trigger>
 * </tlx-menubar>
 * <tlx-menu id="file" popover>…</tlx-menu>
 * <tlx-menu id="edit" popover>…</tlx-menu>
 * ```
 */

import { rovingSet, togglePanel } from './shared.ts';

function initMenubars(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  for (const bar of queryIncludingRoot<HTMLElement>(root, 'tlx-menubar, [role="menubar"][data-tlx-menubar]')) {
    if (bar.dataset.tlxMenubarBound === 'true') continue;
    bar.dataset.tlxMenubarBound = 'true';

    const set = rovingSet(bar, '[data-tlx-menu-trigger]');
    for (const trigger of set.items()) {
      if (!trigger.hasAttribute('role')) trigger.setAttribute('role', 'menuitem');
    }
    set.sync();

    bar.addEventListener('keydown', (event) => {
      if (event.defaultPrevented) return;
      const rtl = getComputedStyle(bar).direction === 'rtl';
      if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
        event.preventDefault();
        set.step(1);
      } else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
        event.preventDefault();
        set.step(-1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        set.focus(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        set.focus(-1);
      } else if (event.key === 'ArrowDown') {
        // The desktop menubar convention: Down opens the focused trigger's
        // menu and lands in it.
        event.preventDefault();
        const trigger = set.active();
        const menuId = trigger?.getAttribute('popovertarget') ?? '';
        const menu = menuId === '' ? null : bar.ownerDocument.getElementById(menuId);
        if (menu !== null) togglePanel(menu, true);
      }
    });

    // Focus landing on a trigger while another menu is open must not leave
    // two menus open; the Popover API's light dismiss already closes the old
    // one, so nothing to do here beyond traversal.
  }
}

export { initMenubars };
