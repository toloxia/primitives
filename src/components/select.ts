/**
 * Custom select: the TLX answer for a select whose popup the app styles.
 *
 * The platform `<select>` stays the default when its popup is fine — it
 * ships focus, keyboard, IME, and form behavior for free. `tlx-select`
 * exists for the case the platform cannot express: a fully stylable popup.
 *
 * Markup contract:
 *
 * ```html
 * <tlx-select name="size" aria-label="Size">
 *   <tlx-option value="s">Small</tlx-option>
 *   <tlx-option value="m" aria-selected="true">Medium</tlx-option>
 *   <tlx-option value="l" aria-disabled="true">Large</tlx-option>
 * </tlx-select>
 * ```
 *
 * `initSelects()` builds the composite from those parts: a real trigger
 * `<button>` (`aria-haspopup="listbox"`, `data-state`), a `[popover]`
 * panel whose `[role="listbox"]` receives the `tlx-option` elements, and
 * — when the host has a `name` — a hidden native `<select>` mirror so
 * `FormData` submissions carry `size=…` like any other control.
 *
 * Behavior: click or Enter/Space toggles the popup; opening focuses the
 * selected option; arrows, Home/End, and typeahead walk options; Enter or
 * click selects, `Esc` and Tab close; `aria-disabled` options are skipped.
 * Every selection rewrites `aria-selected`, mirrors the trigger label and
 * the hidden select, sets the host's `data-value`/`data-state`, and
 * dispatches a bubbling `tlx:change` with the value.
 */

import { bindPanel, bindTriggerToggle, isHidden, panelOpen, rovingSet, togglePanel, typeahead } from './shared.ts';

function options(select: HTMLElement): HTMLElement[] {
  return Array.from(select.querySelectorAll<HTMLElement>('[role="option"]')).filter(
    (option) => option.getAttribute('aria-disabled') !== 'true' && !isHidden(option),
  );
}

function labelOf(option: HTMLElement): string {
  return (option.textContent ?? '').trim();
}

function initSelects(root: ParentNode = document): void {
  for (const select of root.querySelectorAll<HTMLElement>('tlx-select')) {
    if (select.dataset.tlxSelectBound === 'true') continue;
    select.dataset.tlxSelectBound = 'true';
    bindSelect(select);
  }
}

function bindSelect(select: HTMLElement): void {
  const name = select.getAttribute('name');

  // Already-built hosts (a rebound subtree, a reconnected clone) keep their
  // parts; only the listeners are gone, and those are re-attached below.
  let trigger = select.querySelector<HTMLButtonElement>('[data-tlx-select-trigger]');
  let panel = select.querySelector<HTMLElement>('[data-tlx-select-panel]');
  let listbox = panel?.querySelector<HTMLElement>('[role="listbox"]') ?? null;
  let mirror = name !== null ? select.querySelector<HTMLSelectElement>('select[hidden]') : null;

  if (trigger === null || panel === null || listbox === null) {
    // ── Trigger ───────────────────────────────────────────────────────────
    trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.setAttribute('data-tlx-select-trigger', '');
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    if (select.id !== '') trigger.setAttribute('aria-labelledby', select.id);
    else if (select.hasAttribute('aria-label')) trigger.setAttribute('aria-label', select.getAttribute('aria-label')!);

    // ── Panel + listbox; the authored options move inside ─────────────────
    panel = document.createElement('div');
    panel.setAttribute('popover', '');
    panel.setAttribute('data-tlx-select-panel', '');
    listbox = document.createElement('div');
    listbox.setAttribute('role', 'listbox');
    if (select.hasAttribute('aria-label')) listbox.setAttribute('aria-label', select.getAttribute('aria-label')!);
    panel.appendChild(listbox);
    for (const option of Array.from(select.querySelectorAll('tlx-option'))) {
      option.setAttribute('role', 'option');
      option.setAttribute('tabindex', '-1');
      listbox.appendChild(option);
    }

    // ── Hidden native mirror for form participation ───────────────────────
    if (name !== null && mirror === null) {
      mirror = document.createElement('select');
      // `hidden` (not a style): the mirror must stay form-associated and keep
      // contributing to FormData, which display:none alone also allows, but
      // the attribute is structural CSS-free hiding that needs no stylesheet.
      mirror.setAttribute('hidden', '');
      mirror.setAttribute('aria-hidden', 'true');
      mirror.tabIndex = -1;
      mirror.name = name;
      for (const option of listbox.querySelectorAll<HTMLElement>('tlx-option')) {
        const native = document.createElement('option');
        native.value = option.getAttribute('value') ?? labelOf(option);
        native.textContent = labelOf(option);
        if (option.getAttribute('aria-disabled') === 'true') native.disabled = true;
        mirror.appendChild(native);
      }
    }

    select.insertBefore(trigger, select.firstChild);
    select.appendChild(panel);
    if (mirror !== null) select.appendChild(mirror);
  }

  // Initial selection: the author's `data-value`, else an authored
  // `aria-selected="true"`, else the first enabled option (native behavior).
  const all = Array.from(listbox.querySelectorAll<HTMLElement>('tlx-option'));
  const enabled = all.filter((option) => option.getAttribute('aria-disabled') !== 'true');
  const authored =
    all.find(
      (option) =>
        select.dataset.value !== undefined &&
        (option.getAttribute('value') ?? labelOf(option)) === select.dataset.value,
    ) ??
    all.find((option) => option.getAttribute('aria-selected') === 'true') ??
    enabled[0];
  if (authored === undefined) return; // nothing selectable; stay inert
  const initial = labelOf(authored);
  if (mirror !== null && mirror !== undefined) mirror.value = authored.getAttribute('value') ?? initial;

  const set = rovingSet(listbox, '[role="option"]');
  const nextOption = typeahead(() => options(listbox), () => set.active());

  const commit = (option: HTMLElement): void => {
    for (const other of all) {
      other.setAttribute('aria-selected', other === option ? 'true' : 'false');
    }
    const value = option.getAttribute('value') ?? labelOf(option);
    trigger.textContent = labelOf(option);
    select.dataset.value = value;
    if (mirror !== null && mirror !== undefined) mirror.value = value;
    select.dispatchEvent(new CustomEvent('tlx:change', { bubbles: true, detail: { value } }));
  };

  const close = (): void => {
    togglePanel(panel, false);
    trigger.focus();
  };

  commit(authored);
  for (const option of enabled) {
    option.setAttribute('tabindex', option === authored ? '0' : '-1');
  }

  bindPanel(trigger, panel, () => {
    const current =
      listbox.querySelector<HTMLElement>('[role="option"][aria-selected="true"]') ??
      options(listbox)[0];
    current?.focus();
  });

  // The host shares the panel's open state; bindPanel syncs the trigger.
  panel.addEventListener('toggle', () => {
    select.dataset.state = panelOpen(panel) ? 'open' : 'closed';
  });

  bindTriggerToggle(trigger, panel);
  trigger.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      togglePanel(panel, true);
    }
  });

  listbox.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key === 'ArrowDown') {
      event.preventDefault();
      set.step(1);
    } else if (key === 'ArrowUp') {
      event.preventDefault();
      set.step(-1);
    } else if (key === 'Home') {
      event.preventDefault();
      set.focus(0);
    } else if (key === 'End') {
      event.preventDefault();
      set.focus(-1);
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      const option = set.active();
      if (option !== undefined) {
        commit(option);
        close();
      }
    } else if (key === 'Tab') {
      togglePanel(panel, false);
    } else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const match = nextOption(key);
      if (match !== undefined) {
        match.focus();
        event.preventDefault();
      }
    }
  });

  listbox.addEventListener('click', (event) => {
    const option = (event.target as Element | null)?.closest<HTMLElement>('[role="option"]');
    if (option === null || option === undefined || option.getAttribute('aria-disabled') === 'true') return;
    commit(option);
    close();
  });

  // A form reset restores the mirror's default selectedness; re-read it.
  mirror?.form?.addEventListener('reset', () => {
    setTimeout(() => {
      const restored = all.find(
        (option) => (option.getAttribute('value') ?? labelOf(option)) === mirror!.value,
      );
      if (restored !== undefined) commit(restored);
    }, 0);
  });
}

export { initSelects };
