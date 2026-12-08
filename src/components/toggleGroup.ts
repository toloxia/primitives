import { queryIncludingRoot } from '../internal/query.ts';

/**
 * Toggle group: a set of `data-tlx-toggle` buttons managed as one control.
 *
 * Markup contract:
 *
 * ```html
 * <tlx-toggle-group data-tlx-type="single" aria-label="View">
 *   <tlx-toggle-group-item data-value="list" aria-pressed="true">List</tlx-toggle-group-item>
 *   <tlx-toggle-group-item data-value="grid">Grid</tlx-toggle-group-item>
 * </tlx-toggle-group>
 * ```
 *
 * The group owns `aria-pressed` outright: no per-button toggle listener runs
 * inside a group, because two managers would race (the individual flip lands
 * before the group's rule, so "allow none" could never clear). Single mode
 * (the default) keeps exactly one button pressed, radio-style, unless
 * `data-tlx-allow-none` is set; `data-tlx-type="multiple"` presses each
 * independently. The group mirrors the pressed `data-value`s (space
 * separated) on its own `data-value` and fires a bubbling `tlx:change` with
 * the values on every press.
 *
 * Keyboard: one tab stop for the whole group (roving tabindex); arrows and
 * Home/End move focus between the buttons, Enter/Space press the focused
 * one natively. Left/Right are horizontal, Up/Down vertical when
 * `data-tlx-orientation="vertical"` is set, and RTL reading order swaps
 * Left/Right.
 */

import { rovingSet } from './shared.ts';

function pressedButtons(group: HTMLElement): HTMLElement[] {
  return Array.from(
    group.querySelectorAll<HTMLElement>('[data-tlx-toggle][aria-pressed="true"]'),
  );
}

function syncGroup(group: HTMLElement): void {
  const values = pressedButtons(group).map(
    (button) => button.dataset.value ?? (button.textContent ?? '').trim(),
  );
  group.dataset.value = values.join(' ');
  group.dispatchEvent(new CustomEvent('tlx:change', { bubbles: true, detail: { values } }));
}

function initToggleGroups(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  for (const group of queryIncludingRoot<HTMLElement>(root, 'tlx-toggle-group, [data-tlx-toggle-group]')) {
    if (group.dataset.tlxToggleGroupBound === 'true') continue;
    group.dataset.tlxToggleGroupBound = 'true';

    const single = group.dataset.tlxType !== 'multiple';
    const allowNone = group.dataset.tlxAllowNone !== undefined;

    for (const button of group.querySelectorAll<HTMLElement>('[data-tlx-toggle]')) {
      if (button.getAttribute('aria-pressed') === null) {
        button.setAttribute('aria-pressed', 'false');
      }
    }

    // One tab stop, arrows rove: the group behaves like one control even
    // though every member is a real button. Enter/Space stay native.
    const set = rovingSet(group, '[data-tlx-toggle]');
    set.sync();
    // Pointer focus also becomes the tab stop: after a click, Tab and the
    // arrows must continue from where the user is.
    group.addEventListener('focusin', (event) => {
      const button = (event.target as Element | null)?.closest<HTMLElement>('[data-tlx-toggle]');
      if (button === null || button === undefined || !group.contains(button)) return;
      for (const item of set.items()) {
        item.setAttribute('tabindex', item === button ? '0' : '-1');
      }
    });
    group.addEventListener('keydown', (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const key = event.key;
      const vertical = group.getAttribute('data-tlx-orientation') === 'vertical';
      const rtl = getComputedStyle(group).direction === 'rtl';
      const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
      const back = rtl ? 'ArrowRight' : 'ArrowLeft';
      if ((!vertical && key === forward) || (vertical && key === 'ArrowDown')) {
        event.preventDefault();
        set.step(1);
      } else if ((!vertical && key === back) || (vertical && key === 'ArrowUp')) {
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

    group.addEventListener('click', (event) => {
      if (event.defaultPrevented) return;
      const button = (event.target as Element | null)?.closest<HTMLElement>('[data-tlx-toggle]');
      if (button === null || button === undefined || !group.contains(button)) return;
      if (button.getAttribute('aria-disabled') === 'true' || button.matches(':disabled')) return;

      const wasPressed = button.getAttribute('aria-pressed') === 'true';
      if (single) {
        if (wasPressed && !allowNone) return; // already the one; state holds
        for (const other of pressedButtons(group)) {
          other.setAttribute('aria-pressed', 'false');
        }
        button.setAttribute('aria-pressed', wasPressed && allowNone ? 'false' : 'true');
      } else {
        button.setAttribute('aria-pressed', wasPressed ? 'false' : 'true');
      }
      syncGroup(group);
    });

    syncGroup(group);
  }
}

export { initToggleGroups };
