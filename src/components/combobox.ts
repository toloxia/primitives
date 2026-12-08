import { queryIncludingRoot } from '../internal/query.ts';

/**
 * Combobox: an input that filters and selects from a `[role="listbox"]`
 * panel, with `aria-activedescendant` navigation and the Popover API
 * supplying light dismiss and `Esc`.
 *
 * Markup contract:
 *
 * ```html
 * <tlx-combobox>
 *   <tlx-combobox-input aria-expanded="false" aria-controls="opts"
 *                       aria-autocomplete="list" popovertarget="opts"></tlx-combobox-input>
 *   <tlx-combobox-list id="opts" popover>
 *     <tlx-combobox-option data-value="png">PNG</tlx-combobox-option>
 *     <tlx-combobox-option data-value="webp">WebP</tlx-combobox-option>
 *   </tlx-combobox-list>
 * </tlx-combobox>
 * ```
 *
 * Filtering runs on `data-tlx-filter` (`startsWith` default, `contains`,
 * `manual` for a server-driven list) against option text; non-matching
 * options get `hidden`. Arrows move `aria-activedescendant` and open the
 * panel; Enter picks the active option into the input; picking dispatches
 * `tlx:change` with the option's `data-value`.
 */

import { bindPanel, bindTriggerToggle, itemValue, panelOpen, togglePanel } from './shared.ts';

interface Parts {
  input: HTMLInputElement;
  listbox: HTMLElement;
  options(): HTMLElement[];
}

function collect(root: HTMLElement): Parts | undefined {
  const input = root.querySelector<HTMLInputElement>(
    'input[role="combobox"], [role="combobox"]',
  );
  const listbox = root.querySelector<HTMLElement>('[role="listbox"]');
  if (input === null || listbox === null) return undefined;
  return {
    input,
    listbox,
    options: () => Array.from(listbox.querySelectorAll<HTMLElement>('[role="option"]')),
  };
}

function matches(filter: string, query: string, option: HTMLElement): boolean {
  if (filter === 'manual') return true;
  const text = (option.textContent ?? '').trim().toLowerCase();
  const needle = query.trim().toLowerCase();
  if (needle === '') return true;
  return filter === 'contains' ? text.includes(needle) : text.startsWith(needle);
}

function applyFilter(parts: Parts, filter: string, filtered: WeakSet<HTMLElement>): void {
  if (filter === 'manual') return;
  const query = parts.input.value;
  for (const option of parts.options()) {
    if (matches(filter, query, option)) {
      if (filtered.delete(option)) option.removeAttribute('hidden');
    } else if (!option.hasAttribute('hidden')) {
      option.setAttribute('hidden', '');
      filtered.add(option);
    }
  }
}

function setActive(parts: Parts, option: HTMLElement | undefined): void {
  for (const entry of parts.options()) delete entry.dataset.tlxActive;
  if (option === undefined) {
    parts.input.removeAttribute('aria-activedescendant');
    return;
  }
  if (option.id === '') option.id = `tlx-combobox-option-${Math.random().toString(36).slice(2, 8)}`;
  parts.input.setAttribute('aria-activedescendant', option.id);
  // Style hooks cannot follow an id reference, so mirror the active option as
  // a data attribute; aria-activedescendant stays the source of truth.
  option.dataset.tlxActive = 'true';
}

function visibleOptions(parts: Parts): HTMLElement[] {
  return parts.options().filter((option) => option.closest('[hidden], [aria-hidden="true"]') === null);
}

// Disabled options stay visible but are not navigable or pickable, matching
// the listbox module's contract.
function pickable(option: HTMLElement): boolean {
  return option.getAttribute('aria-disabled') !== 'true' && !option.matches(':disabled');
}

function pick(parts: Parts, option: HTMLElement): void {
  for (const entry of parts.options()) {
    entry.setAttribute('aria-selected', entry === option ? 'true' : 'false');
  }
  const value = itemValue(option);
  parts.input.value = (option.textContent ?? '').trim();
  parts.input.dataset.value = value;
  parts.listbox.dataset.value = value;
  togglePanel(parts.listbox, false);
  parts.input.focus();
  parts.input.dispatchEvent(
    new CustomEvent('tlx:change', { bubbles: true, detail: { value } }),
  );
}

function bindCombobox(root: HTMLElement): void {
  const parts = collect(root);
  if (parts === undefined) return;
  root.dataset.tlxComboboxBound = 'true';
  const filter = root.dataset.tlxFilter ?? 'startsWith';
  const live = { current: -1 };
  const filtered = new WeakSet<HTMLElement>();
  const authored = parts.options().find((option) => option.getAttribute('aria-selected') === 'true');
  const label = (authored?.textContent ?? '').trim();
  const initial = authored !== undefined && (parts.input.value === '' || parts.input.value === label)
    ? authored
    : undefined;
  if (initial !== undefined) {
    parts.input.value = label;
    parts.input.dataset.value = itemValue(initial);
  } else if (authored !== undefined) {
    delete parts.input.dataset.value;
  }
  for (const option of parts.options()) {
    option.setAttribute('aria-selected', option === initial ? 'true' : 'false');
  }
  parts.listbox.dataset.value = parts.input.dataset.value ?? '';

  bindPanel(parts.input, parts.listbox, () => {
    applyFilter(parts, filter, filtered);
    const visible = visibleOptions(parts);
    const activeId = parts.input.getAttribute('aria-activedescendant');
    const active = visible.find((option) => option.id === activeId && pickable(option));
    live.current = active === undefined ? -1 : visible.indexOf(active);
    if (active === undefined) setActive(parts, undefined);
  });

  parts.listbox.addEventListener('toggle', () => {
    if (panelOpen(parts.listbox)) return;
    live.current = -1;
    setActive(parts, undefined);
  });

  parts.input.addEventListener('input', () => {
    // Typed text is no longer the previously committed option.
    delete parts.input.dataset.value;
    parts.listbox.dataset.value = '';
    for (const option of parts.options()) {
      if (option.getAttribute('aria-selected') === 'true') option.setAttribute('aria-selected', 'false');
    }
    applyFilter(parts, filter, filtered);
    // Filtering reshuffles the visible list; the highlight index refers to
    // the previous list until the next arrow press recomputes it.
    live.current = -1;
    setActive(parts, undefined);
    // A query that matches nothing has nothing to pick: keep the panel
    // closed rather than showing an empty list (manual mode is always
    // open: the server owns the list, including its empty state).
    const open = filter === 'manual' || visibleOptions(parts).length > 0;
    togglePanel(parts.listbox, open);
  });

  // Clicking the field opens the picker (a combobox that only opens by
  // typing fails the "browse the options" job); popovertarget is button-only
  // in HTML, so the open is script-side. An empty list has nothing to pick.
  bindTriggerToggle(parts.input, parts.listbox, () => visibleOptions(parts).length > 0);

  parts.input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      // The popover close watcher handles dismissal, but focus may land on
      // body after it closes; the APG contract is focus back on the field.
      if (panelOpen(parts.listbox)) {
        event.preventDefault();
        togglePanel(parts.listbox, false);
      }
      parts.input.focus();
      return;
    }
    const all = visibleOptions(parts);
    if (all.length === 0) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      togglePanel(parts.listbox, true);
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      const n = all.length;
      const start = live.current < 0 && delta < 0 ? 0 : live.current;
      let next: HTMLElement | undefined;
      // Walk at most n steps: disabled options are passed over, and a list
      // where every option is disabled leaves the highlight where it was.
      for (let step = 1; step <= n; step++) {
        const candidate = all[(((start + delta * step) % n) + n) % n];
        if (candidate !== undefined && pickable(candidate)) {
          next = candidate;
          live.current = all.indexOf(candidate);
          break;
        }
      }
      if (next !== undefined) {
        setActive(parts, next);
        if (typeof next.scrollIntoView === 'function') {
          next.scrollIntoView({ block: 'nearest' });
        }
      }
    } else if (event.key === 'Enter') {
      const active = document.getElementById(parts.input.getAttribute('aria-activedescendant') ?? '');
      // Enter picks only an option the filter still shows and that is not
      // disabled; a stale activedescendant pointing at a hidden option must
      // not select.
      if (
        active !== null &&
        parts.listbox.contains(active) &&
        visibleOptions(parts).includes(active as HTMLElement) &&
        pickable(active)
      ) {
        event.preventDefault();
        pick(parts, active as HTMLElement);
      }
    }
  });

  parts.listbox.addEventListener('click', (event) => {
    const option = (event.target as Element | null)?.closest<HTMLElement>('[role="option"]');
    if (option !== null && option !== undefined && visibleOptions(parts).includes(option) && pickable(option)) {
      pick(parts, option);
    }
  });

  parts.listbox.addEventListener('pointermove', (event) => {
    const option = (event.target as Element | null)?.closest<HTMLElement>('[role="option"]');
    if (option !== null && option !== undefined && visibleOptions(parts).includes(option) && pickable(option)) {
      setActive(parts, option);
      live.current = visibleOptions(parts).indexOf(option);
    }
  });
}

function initComboboxes(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  for (const element of queryIncludingRoot<HTMLElement>(root, 'tlx-combobox, [data-tlx-combobox]')) {
    if (element.dataset.tlxComboboxBound === 'true') continue;
    bindCombobox(element);
  }
}

export { initComboboxes };
