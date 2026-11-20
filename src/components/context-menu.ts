/**
 * Context menu: a `[role="menu"]` panel opened by right-click or long-press
 * on an owning region, positioned at the pointer with CSS anchor positioning
 * fallback variables.
 *
 * Markup contract:
 *
 * ```html
 * <div data-tlx-context-menu="rowMenu">…region content…</div>
 * <div role="menu" id="rowMenu" popover data-tlx-menu>…</div>
 * ```
 *
 * The module binds `contextmenu` (and a 500 ms long-press for touch), shows
 * the panel, and marks the pointer-placed open with `data-tlx-context-position`
 * plus `--tlx-context-x/y` on the panel, so consumer CSS can place it at the
 * pointer — and fall back to its own trigger-anchored rule otherwise:
 *
 * ```css
 * [role="menu"][popover] {
 *   position: fixed;
 *   inset: auto;
 *   top: anchor(bottom);
 *   left: anchor(left);
 * }
 * [role="menu"][popover][data-tlx-context-position] {
 *   left: var(--tlx-context-x);
 *   top: var(--tlx-context-y);
 * }
 * ```
 *
 * Keyboard users get the same commands through a normal `data-tlx-menu-trigger`
 * button; a context menu that only opens from a pointer interaction is the
 * real-world failure this pairing avoids.
 */

import { togglePanel } from './shared.ts';

const LONG_PRESS_MS = 500;

function openAt(panel: HTMLElement, x: number, y: number): void {
  panel.style.setProperty('--tlx-context-x', `${Math.round(x)}px`);
  panel.style.setProperty('--tlx-context-y', `${Math.round(y)}px`);
  // Marks the open as pointer-placed so consumer CSS can switch from its
  // trigger-anchored rule to the pointer-variable rule. Cleared on close.
  panel.setAttribute('data-tlx-context-position', '');
  togglePanel(panel, true);
}

function initContextMenus(root: ParentNode = document): void {
  for (const region of root.querySelectorAll<HTMLElement>('[data-tlx-context-menu]')) {
    if (region.dataset.tlxContextMenuBound === 'true') continue;
    region.dataset.tlxContextMenuBound = 'true';

    const panel = region.ownerDocument.getElementById(region.dataset.tlxContextMenu ?? '');
    if (panel === null) continue;

    region.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      openAt(panel, event.clientX, event.clientY);
    });
    panel.addEventListener('toggle', () => {
      if (!panel.matches(':popover-open')) panel.removeAttribute('data-tlx-context-position');
    });

    let timer: ReturnType<typeof setTimeout> | undefined;
    let start: { x: number; y: number } | undefined;
    region.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch') return;
      start = { x: event.clientX, y: event.clientY };
      timer = setTimeout(() => {
        if (start !== undefined) openAt(panel, start.x, start.y);
      }, LONG_PRESS_MS);
    });
    const cancel = () => {
      if (timer !== undefined) clearTimeout(timer);
      start = undefined;
    };
    region.addEventListener('pointerup', cancel);
    region.addEventListener('pointercancel', cancel);
    region.addEventListener('pointermove', (event) => {
      // A scroll or drag gesture is not a long-press.
      if (
        start !== undefined &&
        (Math.abs(event.clientX - start.x) > 10 || Math.abs(event.clientY - start.y) > 10)
      ) {
        cancel();
      }
    });
  }
}

export { initContextMenus };
