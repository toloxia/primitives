import { queryIncludingRoot } from '../internal/query.ts';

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
 *   <tlx-select-option value="s">Small</tlx-select-option>
 *   <tlx-select-option value="m" aria-selected="true">Medium</tlx-select-option>
 *   <tlx-select-option value="l" aria-disabled="true">Large</tlx-select-option>
 * </tlx-select>
 * ```
 *
 * `initSelects()` builds the composite from those parts: a real trigger
 * `<button>` (`aria-haspopup="listbox"`, `data-state`), a `[popover]`
 * panel whose `[role="listbox"]` receives the `tlx-select-option` elements, and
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

const SELECT_OPTION = 'tlx-option, tlx-select-option';

function options(select: HTMLElement): HTMLElement[] {
  return Array.from(select.querySelectorAll<HTMLElement>('[role="option"]')).filter(
    (option) => option.getAttribute('aria-disabled') !== 'true' && !isHidden(option),
  );
}

function labelOf(option: HTMLElement): string {
  return (option.textContent ?? '').trim();
}

function initSelects(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  for (const select of queryIncludingRoot<HTMLElement>(root, 'tlx-select')) {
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
  let createdMirror = false;

  if (trigger === null || panel === null || listbox === null) {
    // ── Trigger ───────────────────────────────────────────────────────────
    trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.setAttribute('data-tlx-select-trigger', '');
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    if (select.hasAttribute('aria-labelledby')) trigger.setAttribute('aria-labelledby', select.getAttribute('aria-labelledby')!);
    else if (select.hasAttribute('aria-label')) trigger.setAttribute('aria-label', select.getAttribute('aria-label')!);
    else if (select.id !== '') trigger.setAttribute('aria-labelledby', select.id);

    // ── Panel + listbox; the authored options move inside ─────────────────
    panel = document.createElement('div');
    panel.setAttribute('popover', '');
    panel.setAttribute('data-tlx-select-panel', '');
    listbox = document.createElement('div');
    listbox.setAttribute('role', 'listbox');
    if (select.hasAttribute('aria-labelledby')) listbox.setAttribute('aria-labelledby', select.getAttribute('aria-labelledby')!);
    else if (select.hasAttribute('aria-label')) listbox.setAttribute('aria-label', select.getAttribute('aria-label')!);
    panel.appendChild(listbox);
    for (const option of Array.from(select.querySelectorAll(SELECT_OPTION))) {
      option.setAttribute('role', 'option');
      option.setAttribute('tabindex', '-1');
      listbox.appendChild(option);
    }

    // ── Hidden native mirror for form participation ───────────────────────
    if (name !== null && mirror === null) {
      mirror = document.createElement('select');
      createdMirror = true;
      // `hidden` (not a style): the mirror must stay form-associated and keep
      // contributing to FormData, which display:none alone also allows, but
      // the attribute is structural CSS-free hiding that needs no stylesheet.
      mirror.setAttribute('hidden', '');
      mirror.setAttribute('aria-hidden', 'true');
      mirror.tabIndex = -1;
      mirror.name = name;
      for (const option of listbox.querySelectorAll<HTMLElement>(SELECT_OPTION)) {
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

  const syncDisabled = () => {
    const disabled = select.hasAttribute('disabled') || select.getAttribute('aria-disabled') === 'true';
    trigger.disabled = disabled;
    if (mirror !== null && mirror !== undefined) mirror.disabled = disabled;
    if (disabled) togglePanel(panel, false);
  };
  syncDisabled();
  new MutationObserver(syncDisabled).observe(select, {
    attributes: true,
    attributeFilter: ['disabled', 'aria-disabled'],
  });

  // Initial selection: the author's `data-value`, else an authored
  // `aria-selected="true"`, else the first enabled option (native behavior).
  const all = Array.from(listbox.querySelectorAll<HTMLElement>(SELECT_OPTION));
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
  if (mirror !== null && mirror !== undefined) {
    if (createdMirror) {
      const defaultOption = mirror.options[all.indexOf(authored)];
      if (defaultOption !== undefined) defaultOption.defaultSelected = true;
    }
    mirror.value = authored.getAttribute('value') ?? initial;
  }

  const set = rovingSet(listbox, '[role="option"]');
  const nextOption = typeahead(() => options(listbox), () => set.active());

  const commit = (option: HTMLElement, announce = true): void => {
    for (const other of all) {
      other.setAttribute('aria-selected', other === option ? 'true' : 'false');
      other.setAttribute('tabindex', other === option ? '0' : '-1');
    }
    const value = option.getAttribute('value') ?? labelOf(option);
    trigger.textContent = labelOf(option);
    select.dataset.value = value;
    if (mirror !== null && mirror !== undefined) mirror.value = value;
    if (announce) select.dispatchEvent(new CustomEvent('tlx:change', { bubbles: true, detail: { value } }));
  };

  const close = (): void => {
    togglePanel(panel, false);
    trigger.focus();
  };

  commit(authored, false);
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

  bindTriggerToggle(trigger, panel, () => !trigger.disabled);
  trigger.addEventListener('keydown', (event) => {
    if (!trigger.disabled && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      togglePanel(panel, true);
    }
  });

  listbox.addEventListener('keydown', (event) => {
    if (trigger.disabled) return;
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
        set.focus(set.items().indexOf(match));
        event.preventDefault();
      }
    }
  });

  listbox.addEventListener('click', (event) => {
    const option = (event.target as Element | null)?.closest<HTMLElement>('[role="option"]');
    if (trigger.disabled || option === null || option === undefined || !options(listbox).includes(option)) return;
    commit(option);
    close();
  });

  // A form reset restores the mirror's default selectedness; re-read it.
  (mirror?.form ?? select.closest('form'))?.addEventListener('reset', (event) => {
    setTimeout(() => {
      if (event.defaultPrevented) return;
      const restored = mirror === null || mirror === undefined ? authored : all.find(
        (option) => (option.getAttribute('value') ?? labelOf(option)) === mirror.value,
      );
      if (restored !== undefined) commit(restored, false);
    }, 0);
  });
}

export { initSelects };
