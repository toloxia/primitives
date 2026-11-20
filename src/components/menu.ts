/**
 * Menus: the unstyled behavior behind `[role="menu"]` markup, built on the
 * Popover API for light dismiss, `Esc`, and top-layer stacking.
 *
 * Markup contract:
 *
 * ```html
 * <button data-tlx-menu-trigger aria-haspopup="menu" popovertarget="m">Open</button>
 * <div role="menu" id="m" popover data-tlx-menu aria-labelledby="...">
 *   <button role="menuitem">Rename</button>
 *   <button role="menuitemcheckbox" aria-checked="true">Grid</button>
 *   <hr role="separator" />
 *   <div role="group" aria-label="Sort">
 *     <button role="menuitemradio" aria-checked="true">Newest</button>
 *     <button role="menuitemradio">Oldest</button>
 *   </div>
 * </div>
 * ```
 *
 * The module keeps `aria-expanded`/`data-state` in sync, moves focus into the
 * menu on open, roves arrows (skipping separators and disabled items) with
 * Home/End and typeahead, toggles `menuitemcheckbox` on activation, and makes
 * `menuitemradio` exclusive inside its `[role="group"]`. Activating a plain
 * item closes the menu and returns focus to the trigger; checkbox and radio
 * items update state in place and stay open.
 *
 * A nested trigger (`data-tlx-submenu` pointing at another `[popover]` menu)
 * opens its child menu on Enter/Space/Right and closes on Left.
 */

import {
  bindPanel,
  focusTrigger,
  isHidden,
  itemValue,
  panelOpen,
  togglePanel,
  typeahead,
} from './shared.ts';

const ITEM_SELECTOR =
  '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]';

function items(menu: HTMLElement): HTMLElement[] {
  return Array.from(menu.querySelectorAll<HTMLElement>(ITEM_SELECTOR)).filter(
    (item) =>
      item.getAttribute('aria-disabled') !== 'true' &&
      item.getAttribute('aria-hidden') !== 'true' &&
      !isHidden(item),
  );
}

function activateItem(item: HTMLElement, menu: HTMLElement, trigger: HTMLElement): void {
  const role = item.getAttribute('role');
  if (role === 'menuitemcheckbox') {
    item.setAttribute(
      'aria-checked',
      item.getAttribute('aria-checked') === 'true' ? 'false' : 'true',
    );
  } else if (role === 'menuitemradio') {
    const group = item.closest('[role="group"]');
    if (group !== null) {
      for (const sibling of group.querySelectorAll<HTMLElement>('[role="menuitemradio"]')) {
        sibling.setAttribute('aria-checked', sibling === item ? 'true' : 'false');
      }
    }
  }

  menu.dispatchEvent(
    new CustomEvent('tlx:select', { bubbles: true, detail: { item, value: itemValue(item) } }),
  );

  // Plain items activate and close, returning focus to the trigger. Stateful
  // items (checkbox, radio) flip in place and keep the menu open — the
  // convention for state menus — and submenu triggers hand off to their own
  // panel instead of closing.
  if (item.getAttribute('role') === 'menuitem' && item.dataset.tlxSubmenu === undefined) {
    togglePanel(menu, false);
    trigger.focus();
  }
}

function bindMenu(menu: HTMLElement): void {
  const find = (): HTMLElement | undefined => {
    const all = items(menu);
    const current = menu.ownerDocument.activeElement;
    return all.find((item) => item === current) ?? undefined;
  };
  const nextItem = typeahead(() => items(menu), find);

  const move = (delta: 1 | -1) => {
    const all = items(menu);
    const current = find();
    const index = current === undefined ? (delta === 1 ? 0 : all.length - 1) : all.indexOf(current) + delta;
    const next = all[((index % all.length) + all.length) % all.length];
    if (next !== undefined) next.focus();
  };

  menu.addEventListener('keydown', (event) => {
    const key = event.key;
    const rtl = getComputedStyle(menu).direction === 'rtl';
    if (key === 'ArrowDown') {
      event.preventDefault();
      move(1);
    } else if (key === 'ArrowUp') {
      event.preventDefault();
      move(-1);
    } else if (key === 'Home') {
      event.preventDefault();
      items(menu)[0]?.focus();
    } else if (key === 'End') {
      event.preventDefault();
      const all = items(menu);
      all[all.length - 1]?.focus();
    } else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const match = nextItem(key);
      if (match !== undefined) {
        match.focus();
        event.preventDefault();
      }
    } else if (key === 'Enter' || key === ' ') {
      const item = find();
      if (item !== undefined) {
        event.preventDefault();
        activateItem(item, menu, findTrigger(menu));
      }
    } else if (key === 'Tab') {
      // A menu is not a focus trap: close it, put focus back on the trigger,
      // and let the browser's default Tab continue from there.
      togglePanel(menu, false);
      focusTrigger(findTrigger(menu));
    } else if (key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
      event.preventDefault();
      openSubmenu(menu);
    } else if (key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
      // Inside a submenu this hides the menu and returns to its trigger;
      // at top level the Popover API owns closing and the key does nothing.
      if (menu.dataset.tlxNested === 'true') {
        event.preventDefault();
        const trigger = findTrigger(menu);
        togglePanel(menu, false);
        trigger.focus();
      }
    }
  });

  menu.addEventListener('click', (event) => {
    const item = (event.target as Element | null)?.closest<HTMLElement>(ITEM_SELECTOR);
    if (item !== null && item !== undefined && menu.contains(item)) {
      activateItem(item, menu, findTrigger(menu));
    }
  });

  // Pointer movement moves highlight focus so hover and keyboard share one
  // state (aria has no "highlighted"; focus is the honest carrier).
  menu.addEventListener('pointermove', (event) => {
    const item = (event.target as Element | null)?.closest<HTMLElement>(ITEM_SELECTOR);
    if (
      item !== null &&
      item !== undefined &&
      item.getAttribute('aria-disabled') !== 'true' &&
      document.activeElement !== item
    ) {
      item.focus();
    }
  });
}

function findTrigger(menu: HTMLElement): HTMLElement {
  const labelled = menu.getAttribute('aria-labelledby');
  const explicit = menu.dataset.tlxTrigger !== undefined
    ? menu.ownerDocument.getElementById(menu.dataset.tlxTrigger)
    : labelled !== null
      ? menu.ownerDocument.getElementById(labelled)
      : null;
  return (
    explicit ??
    menu.ownerDocument.querySelector<HTMLElement>(
      `[popovertarget="${menu.id}"], [aria-controls~="${menu.id}"]`,
    ) ??
    menu.parentElement ??
    menu
  );
}

function openSubmenu(menu: HTMLElement): void {
  const item = items(menu).find((entry) => entry === menu.ownerDocument.activeElement);
  const nestedId = item?.dataset.tlxSubmenu;
  if (nestedId === undefined) return;
  const nested = menu.ownerDocument.getElementById(nestedId);
  if (nested === null) return;
  togglePanel(nested, true);
  // Land on the nested menu's first item so arrows and typeahead work at
  // once; bindPanel only syncs state for triggers it binds, and a submenu
  // item is not one.
  items(nested)[0]?.focus();
}

function initMenus(root: ParentNode = document): void {
  for (const menu of root.querySelectorAll<HTMLElement>('tlx-menu, [role="menu"][data-tlx-menu]')) {
    if (menu.dataset.tlxMenuBound === 'true') continue;
    menu.dataset.tlxMenuBound = 'true';
    bindMenu(menu);
  }

  for (const trigger of root.querySelectorAll<HTMLElement>('[data-tlx-menu-trigger]')) {
    if (trigger.dataset.tlxTriggerBound === 'true') continue;
    trigger.dataset.tlxTriggerBound = 'true';
    const menuId =
      trigger.getAttribute('popovertarget') ?? trigger.getAttribute('aria-controls') ?? '';
    const menu = trigger.ownerDocument.getElementById(menuId);
    if (menu === null) continue;
    let focusLast = false;
    bindPanel(trigger, menu, () => {
      // Focus lands on the menu itself; drop into the first item immediately
      // so arrows and typeahead work without an extra Tab.
      const all = items(menu);
      (focusLast ? all[all.length - 1] : all[0])?.focus();
      focusLast = false;
    });
    trigger.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      focusLast = event.key === 'ArrowUp';
      if (!panelOpen(menu)) {
        togglePanel(menu, true);
      } else {
        const all = items(menu);
        (focusLast ? all[all.length - 1] : all[0])?.focus();
        focusLast = false;
      }
    });
  }

  // Mark nested menus so ArrowLeft knows to close outward, and sync each
  // submenu trigger's aria-expanded with its panel.
  for (const item of root.querySelectorAll<HTMLElement>('[data-tlx-submenu]')) {
    const doc = root instanceof Document ? root : root.ownerDocument;
    const nested = doc?.getElementById(item.dataset.tlxSubmenu ?? '');
    if (nested === null || nested === undefined) continue;
    nested.dataset.tlxNested = 'true';
    if (nested.id !== '') item.setAttribute('aria-controls', nested.id);
    item.setAttribute('aria-haspopup', 'menu');
    // Default the expanded state, never override an authored one: focus
    // return and light dismiss both read it.
    if (item.getAttribute('aria-expanded') === null) {
      item.setAttribute('aria-expanded', 'false');
    }
  }
}

export { initMenus };
