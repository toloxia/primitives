import { queryIncludingRoot } from '../internal/query.ts';

/**
 * Tabs: the unstyled behavior behind `role="tablist"` markup.
 *
 * Markup contract (everything else stays the author's):
 *
 * ```html
 * <tlx-tabs aria-label="Views">
 *   <tlx-tab data-panel="overview" aria-selected="true">Overview</tlx-tab>
 *   <tlx-tab data-panel="details">Details</tlx-tab>
 * </tlx-tabs>
 * <tlx-tab-panel id="overview">Overview content</tlx-tab-panel>
 * <tlx-tab-panel id="details" hidden>Details content</tlx-tab-panel>
 * ```
 *
 * The module wires roving tabindex, arrow/Home/End navigation, automatic
 * (`data-activation="automatic"`, the default) or manual activation,
 * `aria-controls` when a tab omits it, and the `hidden` swap on panels.
 * `data-state` is not used here: `aria-selected` already carries selection.
 */

import { pairIds, rovingSet, type RovingSet } from './shared.ts';

function panelFor(tab: HTMLElement): HTMLElement | null {
  const doc = tab.ownerDocument;
  const explicit = tab.dataset.panel ?? tab.getAttribute('aria-controls');
  if (explicit !== null && explicit !== undefined && explicit !== '') {
    return doc.getElementById(explicit);
  }
  if (tab.id === '') return null;
  return doc.getElementById(`${tab.id}-panel`) ??
    Array.from(doc.querySelectorAll<HTMLElement>('[role="tabpanel"][aria-labelledby]'))
      .find((panel) => panel.getAttribute('aria-labelledby')?.split(/\s+/).includes(tab.id)) ?? null;
}

function selectTab(tab: HTMLElement, list: HTMLElement, announce = true): void {
  const tabs = Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]'));
  const value = tab.dataset.value ?? tab.id;
  const changed = tabs.some((item) => (item.getAttribute('aria-selected') === 'true') !== (item === tab));

  for (const item of tabs) {
    const selected = item === tab;
    item.setAttribute('aria-selected', selected ? 'true' : 'false');
    item.setAttribute('tabindex', selected ? '0' : '-1');
    const panel = panelFor(item);
    if (panel !== null) {
      if (item.dataset.panel === undefined && panel.id !== '') {
        item.setAttribute('aria-controls', panel.id);
      } else if (item.dataset.panel !== undefined) {
        item.setAttribute('aria-controls', item.dataset.panel);
      }
      if (selected) panel.removeAttribute('hidden');
      else panel.setAttribute('hidden', '');
    }
  }

  list.dataset.value = value;
  if (announce && changed) {
    list.dispatchEvent(
      new CustomEvent('tlx:change', { bubbles: true, detail: { value } }),
    );
  }
}

function bindList(list: HTMLElement): void {
  const set: RovingSet = rovingSet(list, '[role="tab"]');
  set.sync();

  if (!list.hasAttribute('aria-orientation')) {
    list.setAttribute('aria-orientation', 'horizontal');
  }

  const move = (delta: 1 | -1) => {
    set.step(delta);
    if (list.dataset.activation !== 'manual') {
      const active = set.active();
      if (active) selectTab(active, list);
    }
  };

  list.addEventListener('focusout', (event) => {
    if (event.relatedTarget instanceof Node && list.contains(event.relatedTarget)) return;
    const items = set.items();
    const selected = items.find((item) => item.getAttribute('aria-selected') === 'true') ?? items[0];
    for (const item of items) item.tabIndex = item === selected ? 0 : -1;
  });

  list.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key;
    const horizontal = list.getAttribute('aria-orientation') !== 'vertical';
    // In RTL reading order Left and Right swap meaning.
    const rtl = horizontal && getComputedStyle(list).direction === 'rtl';
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    if ((horizontal && key === forward) || (!horizontal && key === 'ArrowDown')) {
      event.preventDefault();
      move(1);
    } else if ((horizontal && key === back) || (!horizontal && key === 'ArrowUp')) {
      event.preventDefault();
      move(-1);
    } else if (key === 'Home') {
      event.preventDefault();
      set.focus(0);
      const first = set.active();
      if (first !== undefined && list.dataset.activation !== 'manual') selectTab(first, list);
    } else if (key === 'End') {
      event.preventDefault();
      set.focus(-1);
      const last = set.active();
      if (last !== undefined && list.dataset.activation !== 'manual') selectTab(last, list);
    }
  });

  list.addEventListener('click', (event) => {
    if (event.defaultPrevented) return;
    const tab = (event.target as Element | null)?.closest<HTMLElement>('[role="tab"]');
    if (tab !== null && tab !== undefined && list.contains(tab)) {
      // A disabled tab is a visible no: keep the current selection.
      if (tab.getAttribute('aria-disabled') === 'true' || tab.matches(':disabled')) return;
      selectTab(tab, list);
    }
  });

  // Keyboard activation (Space/Enter on a button fires click, which the
  // handler above already routes; nothing extra needed).
}

function initTabs(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  for (const list of queryIncludingRoot<HTMLElement>(root, 'tlx-tabs, [role="tablist"][data-tlx-tabs]')) {
    if (list.dataset.tlxTabsBound === 'true') continue;
    list.dataset.tlxTabsBound = 'true';
    bindList(list);

    // Pair tabs with panels that omitted explicit wiring, then honour the
    // markup's initial `aria-selected` (first tab wins when none is set).
    const tabs = Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]'));
    for (const tab of tabs) {
      const panel = panelFor(tab);
      if (panel !== null) {
        pairIds(tab, panel, 'tlx-tabs');
        if (tab.getAttribute('aria-controls') === null) {
          tab.setAttribute('aria-controls', panel.id);
        }
        if (panel.getAttribute('aria-labelledby') === null) {
          panel.setAttribute('aria-labelledby', tab.id);
        }
        // APG asks for a focusable panel when its content has no focusable
        // child; a tab stop is harmless when it does, and keeps the panel
        // reachable for every author's content.
        if (panel.getAttribute('tabindex') === null) {
          panel.setAttribute('tabindex', '0');
        }
      }
    }

    const enabled = tabs.filter((tab) => tab.getAttribute('aria-disabled') !== 'true' && !tab.matches(':disabled'));
    const initial = enabled.find((tab) => tab.getAttribute('aria-selected') === 'true') ?? enabled[0];
    // Initial selection only reconciles the markup; no change event fires
    // before any user interaction.
    if (initial !== undefined) selectTab(initial, list, false);
  }
}

export { initTabs };
