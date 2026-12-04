/**
 * Shared machinery for the unstyled component behaviors.
 *
 * The contract across every component: ARIA attributes carry state
 * (`aria-expanded`, `aria-selected`, `aria-checked`, `aria-disabled`),
 * `data-state="open|closed"` marks poppable parts (the same vocabulary
 * `@toloxia-beta/primitives-react` prints), and nothing here ships styles.
 */

/** The open/closed marker every poppable part exposes. */
export type DataState = 'open' | 'closed';

/** True only when an ARIA state attribute is explicitly affirming. */
function isTrue(element: Element, attribute: string): boolean {
  return element.getAttribute(attribute) === 'true';
}

/**
 * Hidden in the way consumers actually hide things: the `[hidden]`
 * attribute, `aria-hidden="true"`, inline `display`/`visibility`, or
 * stylesheet rules — via `checkVisibility()` where the engine has it (it
 * resolves the cascade), falling back to the attribute and inline-style
 * walk where it does not (test DOMs, older engines).
 */
export function isHidden(element: Element): boolean {
  if (element.closest('[hidden]') !== null) return true;
  let node: Element | null = element;
  while (node !== null) {
    if (isTrue(node, 'aria-hidden')) return true;
    if (node instanceof HTMLElement) {
      if (node.style.display === 'none' || node.style.visibility === 'hidden') return true;
    }
    node = node.parentElement;
  }
  if (typeof (element as HTMLElement).checkVisibility === 'function') {
    return !(element as HTMLElement).checkVisibility({ checkVisibilityCSS: true });
  }
  return false;
}

/** `:popover-open` without throwing where the pseudo-class is unknown. */
export function panelOpen(panel: Element): boolean {
  try {
    return panel.matches(':popover-open');
  } catch {
    return false;
  }
}

/**
 * A [popover] panel and its trigger, kept in state sync.
 *
 * The Popover API already supplies light dismiss, `Esc`, and top-layer
 * stacking; this helper only mirrors the state onto the parts the contract
 * promises: `data-state` on both, `aria-expanded` (and optional
 * `aria-controls`) on the trigger, and focus return to the trigger when the
 * panel closes while focus sits inside it.
 */
export function focusTrigger(trigger: HTMLElement): void {
  // tlx-button hosts are not focusable themselves; focus the guaranteed
  // native control inside before falling back to the host.
  const target = trigger.matches('a[href], button, input, select, textarea, [tabindex]')
    ? trigger
    : trigger.querySelector<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]',
      );
  (target ?? trigger).focus();
}

/**
 * Link a popup panel to its trigger with CSS anchor positioning, so author
 * CSS can place the panel with `anchor()` without inventing and matching
 * anchor names. The name derives from the panel's `id` (popovers have one;
 * a counter covers generated panels that do not) and is written inline:
 * structural wiring, not presentation. Each side is skipped when the
 * author already wired it themselves, in markup or a stylesheet. No-op
 * where the engine lacks anchor support.
 */
let anchorCounter = 0;

export function wirePopupAnchor(trigger: HTMLElement, panel: HTMLElement): void {
  if (typeof CSS === 'undefined' || !CSS.supports('anchor-name: --tlx')) return;
  // A trigger inside a wrapper (tlx-button, tlx-input) is the behavior; the
  // host is the painted chrome. Anchor to the host so a panel aligns with
  // the visual control edge rather than the control's content box, which
  // host padding shifts inward.
  const anchorTrigger =
    trigger.closest<HTMLElement>('tlx-button, tlx-input') ?? trigger;
  const base = panel.id !== '' ? panel.id : `anon-${++anchorCounter}`;
  const name = `--tlx-panel-${base.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
  // Unwired states: empty (test DOMs), `none` (anchor-name's initial),
  // `normal` (position-anchor's initial).
  const wired = (value: string) => value !== '' && value !== 'none' && value !== 'normal';
  if (!wired(getComputedStyle(anchorTrigger).getPropertyValue('anchor-name'))) {
    anchorTrigger.style.setProperty('anchor-name', name);
  }
  if (!wired(getComputedStyle(panel).getPropertyValue('position-anchor'))) {
    panel.style.setProperty('position-anchor', name);
  }
  // Placement fallback: with the anchor pair wired but no authored
  // top/left, a popover parks in its default spot. The module only stamps
  // data-tlx-placed; the shipped stylesheet rule (style/elements.css and
  // the default UI) turns that hook into anchor() placement under the
  // trigger's left edge. An attribute + RULE, never inline styles: any
  // authored placement rule outranks it, so nothing the consumer writes
  // is overridden.
  // Always stamped: computed top/left on a display:none popover are
  // engine-dependent ('auto', '', or resolved zeros), so guessing "unplaced"
  // misfires. The shipped rule is a single-attribute selector that ANY
  // authored rule outranks, so stamping is always safe.
  panel.setAttribute('data-tlx-placed', 'true');
}

export function bindPanel(
  trigger: HTMLElement,
  panel: HTMLElement,
  onOpen?: () => void,
): () => void {
  wirePopupAnchor(trigger, panel);
  const sync = () => {
    const open = panelOpen(panel);
    const state: DataState = open ? 'open' : 'closed';
    panel.setAttribute('data-state', state);
    trigger.setAttribute('data-state', state);
    trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!open && panel.contains(document.activeElement)) {
      focusTrigger(trigger);
    }
    if (open) onOpen?.();
  };
  panel.addEventListener('toggle', sync);
  sync();
  return () => panel.removeEventListener('toggle', sync);
}

/** Show or hide a popover panel from script (no-op where unsupported). */
export function togglePanel(panel: HTMLElement, open: boolean): void {
  if (open && panelOpen(panel)) return;
  if (!open && !panelOpen(panel)) return;
  if (open) {
    if (typeof panel.showPopover === 'function') panel.showPopover();
  } else if (typeof panel.hidePopover === 'function') {
    panel.hidePopover();
  }
}

/**
 * Trigger toggle for module-driven [popover] panels — triggers with no
 * `popovertarget` attribute, so the browser never learns they invoked the
 * panel.
 *
 * A real click on the trigger while the panel is open light-dismisses the
 * panel between pointerdown and click (the `toggle` event itself fires
 * even later), so by click time the panel reads closed and a naive toggle
 * would re-open it — the panel could never be closed from its own
 * trigger. The open state sampled at pointerdown guards that: if the
 * press started on an open panel that is now closed, this click is the
 * tail of the dismissing gesture and keeps the panel closed. Synthetic
 * clicks (tests, AT) skip pointerdown and toggle normally.
 */
export function bindTriggerToggle(
  trigger: HTMLElement,
  panel: HTMLElement,
  canOpen: () => boolean = () => true,
): void {
  let pressedWhileOpen = false;
  trigger.addEventListener('pointerdown', () => {
    pressedWhileOpen = panelOpen(panel);
  });
  trigger.addEventListener('click', () => {
    if (panelOpen(panel)) {
      togglePanel(panel, false);
      return;
    }
    if (pressedWhileOpen) {
      pressedWhileOpen = false;
      return;
    }
    if (canOpen()) togglePanel(panel, true);
  });
}

/**
 * Roving tabindex: exactly one item in the set is a tab stop.
 *
 * `active` receives `tabindex="0"`; every other item gets `tabindex="-1"`.
 * Call `move` from arrow-key handlers; the returned `items` accessor reflects
 * the current DOM so dynamically added entries join the set.
 */
export interface RovingSet {
  items(): HTMLElement[];
  active(): HTMLElement | undefined;
  focus(index: number): void;
  /** Move `+1` or `-1` (wrapping) from the active item and focus it. */
  step(delta: 1 | -1): void;
  sync(): void;
}

export function rovingSet(container: ParentNode, selector: string): RovingSet {
  const items = () =>
    Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
      (item) => !isTrue(item, 'aria-disabled') && !isHidden(item),
    );

  const active = (): HTMLElement | undefined => {
    const all = items();
    // Focus is the truth for where the user is: a pointer click lands focus
    // without touching tabindex, so step from the focused item when it is
    // in the set; otherwise the roving tab stop says where we are.
    const doc = container.ownerDocument;
    const focused = doc?.activeElement;
    if (focused instanceof HTMLElement && all.includes(focused)) return focused;
    return (
      all.find((item) => item.getAttribute('tabindex') === '0') ?? all[0]
    );
  };

  const sync = () => {
    const all = items();
    // Exactly one tab stop, always: with no authored stop, the first item
    // takes it (a set where every item is `-1` would be unreachable by Tab).
    const current = all.find((item) => item.getAttribute('tabindex') === '0') ?? all[0];
    for (const item of all) {
      item.setAttribute('tabindex', item === current ? '0' : '-1');
    }
  };

  const focus = (index: number) => {
    const all = items();
    if (all.length === 0) return;
    const next = all[((index % all.length) + all.length) % all.length];
    if (next === undefined) return;
    for (const item of all) item.setAttribute('tabindex', item === next ? '0' : '-1');
    next.focus();
  };

  return {
    items,
    active,
    focus,
    sync,
    step: (delta) => {
      const all = items();
      if (all.length === 0) return;
      const current = active();
      const index = current === undefined ? 0 : all.indexOf(current);
      focus(index + delta);
    },
  };
}

/**
 * Typeahead: buffers printable characters and returns the matching item,
 * resetting after the standard idle window. `items` is read live on every
 * keystroke so dynamic menus stay correct. `getActive` powers the
 * first-letter repeat convention: typing the same character again cycles to
 * the next item starting with it instead of searching for a two-letter
 * prefix that usually matches nothing.
 */
export function typeahead(
  items: () => HTMLElement[],
  getActive?: () => HTMLElement | undefined,
): (char: string) => HTMLElement | undefined {
  let buffer = '';
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (char: string) => {
    if (timer !== undefined) clearTimeout(timer);
    const all = items();
    const lower = (item: HTMLElement) => (item.textContent ?? '').trim().toLowerCase();

    if (buffer === char) {
      // Repeated first letter: cycle from the item after the active one.
      const active = getActive?.();
      const start = active === undefined ? 0 : all.indexOf(active) + 1;
      const ordered = [...all.slice(start), ...all.slice(0, start)];
      timer = setTimeout(() => {
        buffer = '';
      }, 500);
      return ordered.find((item) => lower(item).startsWith(char.toLowerCase()));
    }

    buffer = buffer + char;
    timer = setTimeout(() => {
      buffer = '';
    }, 500);
    const needle = buffer.toLowerCase();
    return all.find((item) => lower(item).startsWith(needle));
  };
}

/**
 * The value an item contributes to its container's `data-value`.
 * `data-value` wins; the `value` attribute is the element-tier authoring
 * surface's spelling (`<tlx-tree-item value="src">`); text is the last
 * resort.
 */
export function itemValue(item: HTMLElement): string {
  return (
    item.getAttribute('data-value') ??
    item.getAttribute('value') ??
    (item.textContent ?? '').trim()
  );
}

/** Clamp `value` into `[min, max]` (no NaN surprises: bad numbers go to min). */
export function clampNumber(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(Math.max(value, min), max);
}

/**
 * Guarantee both halves of a labelled pair carry `id`s (tabs and panels,
 * triggers and menus) and return them in `[first, second]` order.
 */
export function pairIds(
  first: HTMLElement,
  second: HTMLElement,
  prefix: string,
): [string, string] {
  if (first.id === '') first.id = `${prefix}-${pairCounter++}`;
  if (second.id === '') second.id = `${prefix}-${pairCounter++}`;
  return [first.id, second.id];
}

let pairCounter = 0;
