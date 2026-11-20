/**
 * Toolbar: one tab stop for a row (or column) of controls.
 *
 * Markup contract:
 *
 * ```html
 * <tlx-toolbar aria-label="Formatting">
 *   <button type="button" data-value="bold">Bold</button>
 *   <button type="button" data-value="italic">Italic</button>
 *   <input type="text" aria-label="Font size" />
 * </tlx-toolbar>
 * ```
 *
 * The attribute tier `<div role="toolbar" data-tlx-toolbar>` binds the same.
 * Native interactive children stay native: buttons, links, inputs, selects,
 * textareas, and anything with a `tabindex`. Roving tabindex keeps exactly
 * one tab stop; arrows walk the items (RTL-aware when horizontal,
 * `data-tlx-orientation="vertical"` swaps to Up/Down), Home/End jump, and
 * `aria-disabled` plus `disabled` items are skipped. Arrows inside text
 * fields stay caret keys: the module never hijacks keys a native control
 * already uses.
 */

import { rovingSet } from './shared.ts';

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), ' +
  'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function initToolbars(root: ParentNode = document): void {
  for (const toolbar of root.querySelectorAll<HTMLElement>('tlx-toolbar, [role="toolbar"][data-tlx-toolbar]')) {
    if (toolbar.dataset.tlxToolbarBound === 'true') continue;
    toolbar.dataset.tlxToolbarBound = 'true';

    const set = rovingSet(toolbar, FOCUSABLE);
    set.sync();

    toolbar.addEventListener('keydown', (event) => {
      const key = event.key;
      const vertical = toolbar.dataset.tlxOrientation === 'vertical';
      const rtl = getComputedStyle(toolbar).direction === 'rtl';
      const forward = vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
      const back = vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';

      // Text-ish controls own their arrow, Home, and End keys.
      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        return;
      }

      if (key === forward) {
        event.preventDefault();
        set.step(1);
      } else if (key === back) {
        event.preventDefault();
        set.step(-1);
      } else if (key === 'Home') {
        event.preventDefault();
        set.focus(0);
      } else if (key === 'End') {
        event.preventDefault();
        set.focus(-1);
      }
    });
  }
}

export { initToolbars };
