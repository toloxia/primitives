/**
 * Combobox: an input that filters and selects from a `[role="listbox"]`
 * panel, with `aria-activedescendant` navigation and the Popover API
 * supplying light dismiss and `Esc`.
 *
 * Markup contract:
 *
 * ```html
 * <div data-tlx-combobox>
 *   <input role="combobox" aria-expanded="false" aria-controls="opts"
 *          aria-autocomplete="list" popovertarget="opts" />
 *   <ul role="listbox" id="opts" popover data-tlx-combobox-list>
 *     <li role="option" data-value="png">PNG</li>
 *     <li role="option" data-value="webp">WebP</li>
 *   </ul>
 * </div>
 * ```
 *
 * Filtering runs on `data-tlx-filter` (`startsWith` default, `contains`,
 * `manual` for a server-driven list) against option text; non-matching
 * options get `hidden`. Arrows move `aria-activedescendant` and open the
 * panel; Enter picks the active option into the input; picking dispatches
 * `tlx:change` with the option's `data-value`.
 */

import { bindPanel, panelOpen, togglePanel } from './shared.ts';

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

function applyFilter(parts: Parts, filter: string): void {
  const query = parts.input.value;
  for (const option of parts.options()) {
    if (matches(filter, query, option)) option.removeAttribute('hidden');
    else option.setAttribute('hidden', '');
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
  return parts.options().filter((option) => !option.hasAttribute('hidden'));
}

// Disabled options stay visible but are not navigable or pickable, matching
// the listbox module's contract.
function pickable(option: HTMLElement): boolean {
  return option.getAttribute('aria-disabled') !== 'true';
}

function pick(parts: Parts, option: HTMLElement): void {
  for (const entry of parts.options()) {
    entry.setAttribute('aria-selected', entry === option ? 'true' : 'false');
  }
  const value = option.dataset.value ?? (option.textContent ?? '').trim();
  parts.input.value = (option.textContent ?? '').trim();
  parts.input.dataset.value = value;
  togglePanel(parts.listbox, false);
  parts.input.dispatchEvent(
    new CustomEvent('tlx:change', { bubbles: true, detail: { value } }),
  );
}

function bindCombobox(root: HTMLElement): void {
  const parts = collect(root);
  if (parts === undefined) return;
  const filter = root.dataset.tlxFilter ?? 'startsWith';
  const live = { current: -1 };

  bindPanel(parts.input, parts.listbox, () => {
    applyFilter(parts, filter);
    live.current = -1;
    setActive(parts, undefined);
  });

  parts.input.addEventListener('input', () => {
    applyFilter(parts, filter);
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
  parts.input.addEventListener('click', () => {
    if (visibleOptions(parts).length > 0) {
      togglePanel(parts.listbox, true);
    }
  });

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
      let next: HTMLElement | undefined;
      // Walk at most n steps: disabled options are passed over, and a list
      // where every option is disabled leaves the highlight where it was.
      for (let step = 1; step <= n; step++) {
        const candidate = all[(((live.current + delta * step) % n) + n) % n];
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
        active.getAttribute('hidden') === null &&
        pickable(active)
      ) {
        event.preventDefault();
        pick(parts, active as HTMLElement);
      }
    }
  });

  parts.listbox.addEventListener('click', (event) => {
    const option = (event.target as Element | null)?.closest<HTMLElement>('[role="option"]');
    if (option !== null && option !== undefined && pickable(option)) {
      pick(parts, option);
    }
  });

  parts.listbox.addEventListener('pointermove', (event) => {
    const option = (event.target as Element | null)?.closest<HTMLElement>('[role="option"]');
    if (option !== null && option !== undefined && pickable(option)) {
      setActive(parts, option);
      live.current = visibleOptions(parts).indexOf(option);
    }
  });
}

function initComboboxes(root: ParentNode = document): void {
  for (const element of root.querySelectorAll<HTMLElement>('tlx-combobox, [data-tlx-combobox]')) {
    if (element.dataset.tlxComboboxBound === 'true') continue;
    element.dataset.tlxComboboxBound = 'true';
    bindCombobox(element);
  }
}

export { initComboboxes };
