import { queryIncludingRoot } from '../internal/query.ts';

/**
 * Listbox: the unstyled behavior behind `[role="listbox"]` markup.
 *
 * Markup contract:
 *
 * ```html
 * <tlx-listbox aria-label="Pick one">
 *   <tlx-listbox-option data-value="png" aria-selected="true">PNG</tlx-listbox-option>
 *   <tlx-listbox-option data-value="webp">WebP</tlx-listbox-option>
 *   <tlx-listbox-option data-value="avif" aria-disabled="true">AVIF</tlx-listbox-option>
 * </tlx-listbox>
 * ```
 *
 * `aria-multiselectable="true"` opts into multiple selection (with Ctrl+A);
 * otherwise selection is exclusive. Arrows/Home/End/typeahead move
 * (`aria-disabled` and hidden options are skipped), Enter/Space activate,
 * click activates, and every change rewrites `aria-selected` plus the
 * container's `data-value` (space-separated when multiple) and dispatches
 * `tlx:change`.
 */

import { isHidden, itemValue, rovingSet, typeahead, type RovingSet } from './shared.ts';

function options(listbox: HTMLElement): HTMLElement[] {
  return Array.from(listbox.querySelectorAll<HTMLElement>('[role="option"]')).filter(
    (option) =>
      option.getAttribute('aria-disabled') !== 'true' &&
      !option.matches(':disabled') &&
      option.getAttribute('aria-hidden') !== 'true' &&
      !isHidden(option),
  );
}

function selected(listbox: HTMLElement): HTMLElement[] {
  return Array.from(listbox.querySelectorAll<HTMLElement>('[role="option"][aria-selected="true"]'));
}

function commit(listbox: HTMLElement, picked: HTMLElement[]): void {
  for (const option of listbox.querySelectorAll<HTMLElement>('[role="option"]')) {
    option.setAttribute('aria-selected', picked.includes(option) ? 'true' : 'false');
  }
  const values = picked.map(itemValue);
  listbox.dataset.value = values.join(' ');
  listbox.dispatchEvent(
    new CustomEvent('tlx:change', { bubbles: true, detail: { values } }),
  );
}

function bindListbox(listbox: HTMLElement): void {
  const set: RovingSet = rovingSet(listbox, '[role="option"]');
  const available = options(listbox);
  if (!available.some((option) => option.getAttribute('tabindex') === '0')) {
    const current = available.find((option) => option.getAttribute('aria-selected') === 'true');
    current?.setAttribute('tabindex', '0');
  }
  set.sync();
  // APG requires aria-selected on every selectable option, not only after
  // the first commit; authored options without it default to unselected.
  for (const option of listbox.querySelectorAll<HTMLElement>('[role="option"]')) {
    if (!option.hasAttribute('aria-selected')) option.setAttribute('aria-selected', 'false');
  }
  listbox.dataset.value = selected(listbox).map(itemValue).join(' ');
  const nextOption = typeahead(() => options(listbox), () => set.active());
  const multi = listbox.getAttribute('aria-multiselectable') === 'true';
  // Shift-click extends from the last pick; markup's existing selection
  // seeds it so a fresh page's first Shift-click already has an anchor.
  let lastPicked: HTMLElement | undefined = selected(listbox)[0];

  const activate = (option: HTMLElement, additive: boolean, range = false) => {
    if (multi && range && lastPicked !== undefined) {
      // Shift-click: the run between the last pick and this one, inclusive.
      const all = options(listbox);
      const from = Math.min(all.indexOf(lastPicked), all.indexOf(option));
      const to = Math.max(all.indexOf(lastPicked), all.indexOf(option));
      if (from !== -1 && to !== -1) {
        commit(listbox, all.slice(from, to + 1));
        return;
      }
    }
    if (multi) {
      const picked = additive
        ? selected(listbox).includes(option)
          ? selected(listbox).filter((entry) => entry !== option)
          : [...selected(listbox), option]
        : selected(listbox).includes(option) && selected(listbox).length === 1
          ? selected(listbox)
          : [option];
      commit(listbox, picked);
    } else {
      commit(listbox, [option]);
    }
    lastPicked = option;
  };

  listbox.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      if (multi && event.shiftKey && lastPicked === undefined) lastPicked = set.active();
      set.step(key === 'ArrowDown' ? 1 : -1);
      const current = set.active();
      if (multi && event.shiftKey && current !== undefined) activate(current, false, true);
    } else if (key === 'Home') {
      event.preventDefault();
      set.focus(0);
    } else if (key === 'End') {
      event.preventDefault();
      set.focus(-1);
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      const option = set.active();
      if (option !== undefined) activate(option, multi || event.ctrlKey || event.metaKey);
    } else if (key === 'a' && (event.ctrlKey || event.metaKey) && multi) {
      event.preventDefault();
      commit(listbox, options(listbox));
    } else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const match = nextOption(key);
      if (match !== undefined) {
        set.focus(set.items().indexOf(match));
        event.preventDefault();
      }
    }
  });

  listbox.addEventListener('click', (event) => {
    const option = (event.target as Element | null)?.closest<HTMLElement>('[role="option"]');
    if (
      option !== null &&
      option !== undefined &&
      listbox.contains(option) &&
      options(listbox).includes(option)
    ) {
        activate(option, (multi && !event.shiftKey) || event.ctrlKey || event.metaKey, event.shiftKey);
      // A click moves focus to the clicked option (tabindex="-1" accepts
      // programmatic focus); the roving marker must follow it or the next
      // Tab re-enters at the stale stop.
      option.setAttribute('tabindex', '0');
      for (const other of options(listbox)) {
        if (other !== option) other.setAttribute('tabindex', '-1');
      }
      option.focus();
    }
  });
}

function initListboxes(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  for (const listbox of queryIncludingRoot<HTMLElement>(root, 'tlx-listbox, [role="listbox"][data-tlx-listbox]')) {
    // A combobox owns its popup's selection and keeps focus on its input.
    if (listbox.closest('tlx-combobox, [data-tlx-combobox]') !== null) continue;
    if (listbox.dataset.tlxListboxBound === 'true') continue;
    listbox.dataset.tlxListboxBound = 'true';
    bindListbox(listbox);
  }
}

export { initListboxes };
