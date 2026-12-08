import { queryIncludingRoot } from '../internal/query.ts';

/**
 * Tree: the unstyled behavior behind `[role="tree"]` markup.
 *
 * Markup contract:
 *
 * ```html
 * <tlx-tree aria-label="Project">
 *   <tlx-tree-item aria-expanded="false">
 *     src
 *     <tlx-tree-group>
 *       <tlx-tree-item>main.ts</tlx-tree-item>
 *     </tlx-tree-group>
 *   </tlx-tree-item>
 * </tlx-tree>
 * ```
 *
 * Roving tabindex over visible tree items; Right expands (or descends into
 * an expanded item's first child), Left collapses (or rises to the parent),
 * Up/Down walk visible items, Home/End jump, printable keys typeahead.
 * Selection is exclusive unless `data-tlx-multi` is set (then Enter/Space
 * toggles and Ctrl/Cmd-A selects all visible items); every change rewrites
 * `aria-selected` and dispatches `tlx:change` with the selected
 * `data-value`s.
 */

import { isHidden, itemValue, typeahead } from './shared.ts';

function visibleItems(tree: HTMLElement): HTMLElement[] {
  return Array.from(tree.querySelectorAll<HTMLElement>('[role="treeitem"]')).filter(
    (item) =>
      item.getAttribute('aria-disabled') !== 'true' &&
      item.getAttribute('aria-hidden') !== 'true' &&
      !isHidden(item),
  );
}

function parentItem(tree: HTMLElement, item: HTMLElement): HTMLElement | undefined {
  return item.parentElement?.closest<HTMLElement>('[role="treeitem"]') ?? undefined;
}

function expand(item: HTMLElement, open: boolean): void {
  if (item.getAttribute('aria-expanded') === null) return;
  item.setAttribute('aria-expanded', open ? 'true' : 'false');
  for (const group of item.querySelectorAll(':scope > [role="group"]')) {
    if (open) {
      group.removeAttribute('hidden');
    } else {
      // Collapsing a subtree that holds focus would strand the tab stop on
      // a hidden element; pull focus back to the collapsed item first.
      if (group.contains(document.activeElement) && document.activeElement instanceof HTMLElement) {
        item.setAttribute('tabindex', '0');
        item.focus();
      }
      group.setAttribute('hidden', '');
    }
  }
}

function bindTree(tree: HTMLElement): void {
  const multi = tree.dataset.tlxMulti !== undefined;
  const nextItem = typeahead(
    () => visibleItems(tree),
    () => (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('[role="treeitem"]') ?? undefined,
  );

  const syncRoving = (focused: HTMLElement) => {
    for (const item of visibleItems(tree)) {
      item.setAttribute('tabindex', item === focused ? '0' : '-1');
    }
  };

  const select = (item: HTMLElement, toggle: boolean) => {
    const current = Array.from(tree.querySelectorAll<HTMLElement>('[role="treeitem"][aria-selected="true"]'));
    const picked = multi && toggle && current.includes(item)
      ? current.filter((entry) => entry !== item)
      : multi
        ? [...current, item]
        : [item];
    for (const entry of tree.querySelectorAll<HTMLElement>('[role="treeitem"]')) {
      entry.setAttribute('aria-selected', picked.includes(entry) ? 'true' : 'false');
    }
    const values = picked.map(itemValue);
    tree.dataset.value = values.join(' ');
    tree.dispatchEvent(new CustomEvent('tlx:change', { bubbles: true, detail: { values } }));
  };

  const move = (from: HTMLElement, delta: 1 | -1): void => {
    const all = visibleItems(tree);
    const next = all[all.indexOf(from) + delta];
    if (next !== undefined) {
      syncRoving(next);
      next.focus();
    }
  };

  tree.addEventListener('keydown', (event) => {
    if (event.defaultPrevented) return;
    const target = event.target;
    if ((event.altKey || event.ctrlKey || event.metaKey) &&
      !(multi && (event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'a')) return;
    const item = document.activeElement?.closest<HTMLElement>('[role="treeitem"]');
    if (item === null || item === undefined || !tree.contains(item)) return;
    const control = target instanceof Element ? target.closest(
      'input, textarea, select, button, a[href], [contenteditable]:not([contenteditable="false"])',
    ) : null;
    if (control !== null &&
      (control !== item || control.matches('input, textarea, select, [contenteditable]:not([contenteditable="false"])'))) return;
    const key = event.key;
    if (event.repeat && (key === 'Enter' || key === ' ')) {
      event.preventDefault();
      return;
    }
    const expandable = item.getAttribute('aria-expanded') !== null;
    const expanded = item.getAttribute('aria-expanded') === 'true';
    const rtl = getComputedStyle(tree).direction === 'rtl';

    if (key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
      event.preventDefault();
      if (expandable && !expanded) expand(item, true);
      else {
        const child = visibleItems(tree).find((candidate) => parentItem(tree, candidate) === item);
        if (child !== undefined) {
          syncRoving(child);
          child.focus();
        }
      }
    } else if (key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
      event.preventDefault();
      if (expandable && expanded) expand(item, false);
      else {
        const parent = parentItem(tree, item);
        if (parent !== undefined) {
          syncRoving(parent);
          parent.focus();
        }
      }
    } else if (key === 'ArrowDown') {
      event.preventDefault();
      move(item, 1);
    } else if (key === 'ArrowUp') {
      event.preventDefault();
      move(item, -1);
    } else if (key === 'Home') {
      event.preventDefault();
      const first = visibleItems(tree)[0];
      if (first !== undefined) {
        syncRoving(first);
        first.focus();
      }
    } else if (key === 'End') {
      event.preventDefault();
      const all = visibleItems(tree);
      const last = all[all.length - 1];
      if (last !== undefined) {
        syncRoving(last);
        last.focus();
      }
    } else if (key === 'Enter') {
      // The file-tree convention: Enter opens (expands) a folder, or
      // selects a leaf; Space always selects.
      event.preventDefault();
      if (expandable) expand(item, !expanded);
      else select(item, true);
    } else if (key === ' ') {
      event.preventDefault();
      select(item, true);
    } else if (key === 'a' && (event.ctrlKey || event.metaKey) && multi) {
      event.preventDefault();
      for (const entry of visibleItems(tree)) entry.setAttribute('aria-selected', 'true');
      const values = Array.from(tree.querySelectorAll<HTMLElement>('[role="treeitem"][aria-selected="true"]')).map(itemValue);
      tree.dataset.value = values.join(' ');
      tree.dispatchEvent(new CustomEvent('tlx:change', { bubbles: true, detail: { values } }));
    } else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const match = nextItem(key);
      if (match !== undefined) {
        match.focus();
        syncRoving(match);
        event.preventDefault();
      }
    }
  });

  tree.addEventListener('click', (event) => {
    if (event.defaultPrevented) return;
    const target = event.target instanceof Element ? event.target : null;
    const item = target?.closest<HTMLElement>('[role="treeitem"]');
    if (
      item === null ||
      item === undefined ||
      !tree.contains(item) ||
      item.getAttribute('aria-disabled') === 'true'
    ) {
      return;
    }
    const nestedControl = target?.closest(
      'input, textarea, select, button, a[href], [contenteditable]:not([contenteditable="false"])',
    );
    if (nestedControl !== null && nestedControl !== undefined && nestedControl !== item && item.contains(nestedControl)) return;
    syncRoving(item);
    // The expander affordance is the author's element; clicking a subtree
    // label toggles expansion when the item is expandable and multi-select
    // is off (matching the file-tree convention).
    if (item.getAttribute('aria-expanded') !== null) {
      expand(item, item.getAttribute('aria-expanded') !== 'true');
    }
    select(item, true);
  });

  // honour markup's expanded state at bind time
  for (const item of tree.querySelectorAll<HTMLElement>('[role="treeitem"][aria-expanded]')) {
    expand(item, item.getAttribute('aria-expanded') === 'true');
  }
  // aria-level: the APG tree pattern's depth contract, read by screen
  // readers per item. Computed from nesting at bind time; an authored
  // level is left alone.
  for (const item of tree.querySelectorAll<HTMLElement>('[role="treeitem"]')) {
    if (item.getAttribute('aria-level') !== null) continue;
    let depth = 1;
    let cursor: HTMLElement | null = item.parentElement;
    while (cursor !== null && cursor !== tree) {
      if (cursor.getAttribute('role') === 'treeitem' || cursor.tagName.toLowerCase() === 'tlx-tree-item') depth++;
      cursor = cursor.parentElement;
    }
    item.setAttribute('aria-level', String(depth));
  }
  const first = visibleItems(tree)[0];
  if (first !== undefined) {
    for (const item of visibleItems(tree)) {
      item.setAttribute('tabindex', item === first ? '0' : '-1');
    }
  }
}

function initTrees(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  for (const tree of queryIncludingRoot<HTMLElement>(root, 'tlx-tree, [role="tree"][data-tlx-tree]')) {
    if (tree.dataset.tlxTreeBound === 'true') continue;
    tree.dataset.tlxTreeBound = 'true';
    bindTree(tree);
  }
}

export { initTrees };
