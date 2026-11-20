import { canUseDOM } from '@primitives/internal/env';

/**
 * Declarative, dependency-free DOM capability detection.
 *
 * A native-first layer decides *which* implementation to use by probing the
 * platform, never by parsing the user agent (UA strings are frozen and reduced
 * and sniffing is unreliable). Each predicate answers one question, "can I
 * lean on this native feature here?", and returns `false` during server
 * rendering, where the only safe answer is "not yet; enhance on the client".
 *
 * These are the probes a higher layer (a framework binding, or any
 * application) uses to pick a native path over a JavaScript fallback:
 *
 * - `supportsNativeDialog`, `<dialog>` + `showModal()` (top layer, focus
 *   trap, inert background, Escape).
 * - `supportsPopover`, the Popover API (light dismiss, top layer, implicit
 *   anchor).
 * - `supportsAnchorPositioning`, CSS anchor positioning, i.e. popovers that
 *   place themselves with no JS.
 * - `supportsCustomizableSelect`, `appearance: base-select` styling of
 *   `<select>` (still absent in Firefox).
 * - `supportsInterestInvokers`, `interestfor` hover/focus popovers (the
 *   design target for tooltips/hover-cards; Chrome only today).
 * - `supportsAriaNotify`, `HTMLElement.ariaNotify()` for announcements
 *   without a hand-managed live region.
 * - `supportsScrollbarGutter`, `scrollbar-gutter`, which removes the need
 *   for JS scrollbar-compensation when locking scroll.
 *
 * Detection is intentionally re-checked per call rather than cached: each
 * result is read once at mount and never hot-pathed, while per-call evaluation
 * keeps every predicate side-effect-free, tree-shakeable, and simple to test.
 */

/** `<dialog>` with a modal display mode and `showModal()`. */
export function supportsNativeDialog(): boolean {
  if (!canUseDOM) {
    return false;
  }
  return typeof window.HTMLDialogElement === 'function' &&
    'showModal' in window.HTMLDialogElement.prototype;
}

/** The Popover API: `popover` attribute + `showPopover()`/`togglePopover()`. */
export function supportsPopover(): boolean {
  if (!canUseDOM) {
    return false;
  }
  return 'popover' in window.HTMLElement.prototype &&
    typeof window.HTMLElement.prototype.togglePopover === 'function';
}

/** CSS anchor positioning (`anchor()`, `anchor-name`, `position-anchor`). */
export function supportsAnchorPositioning(): boolean {
  if (!canUseDOM) {
    return false;
  }
  return typeof CSS !== 'undefined' && CSS.supports('position-anchor', '--tx-a');
}

/** Customizable `<select>` via `appearance: base-select`. */
export function supportsCustomizableSelect(): boolean {
  if (!canUseDOM) {
    return false;
  }
  return typeof CSS !== 'undefined' && CSS.supports('appearance', 'base-select');
}

/** Interest invokers: `interestfor` / `interestForElement` (hover popovers). */
export function supportsInterestInvokers(): boolean {
  if (!canUseDOM) {
    return false;
  }
  return Object.hasOwn(window.HTMLElement.prototype, 'interestForElement');
}

/** `HTMLElement.ariaNotify()`, announce without managing a live region. */
export function supportsAriaNotify(): boolean {
  if (!canUseDOM) {
    return false;
  }
  return typeof (window.HTMLElement.prototype as { ariaNotify?: unknown }).ariaNotify === 'function';
}

/** `scrollbar-gutter`, native gutter reservation (no JS scroll-lock padding). */
export function supportsScrollbarGutter(): boolean {
  if (!canUseDOM) {
    return false;
  }
  return 'scrollbarGutter' in document.documentElement.style;
}
