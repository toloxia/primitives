import { canUseDOM } from '@primitives/internal/env';
import { supportsScrollbarGutter } from '@primitives/dom/capabilities';

/**
 * Prevents background scrolling behind a modal surface (native
 * `<dialog open>`, a popover, or any overlay that needs to lock the page)
 * without pulling in a framework.
 *
 * The browser has no single "lock scroll" primitive that preserves layout, so
 * this is one of the few places a framework-neutral package legitimately needs
 * JavaScript. Where the platform can do it declaratively it is preferred, * `overflow: clip` plus `scrollbar-gutter: stable` avoids the layout shift with
 * no JS at all, and this utility detects that support and leans on it. It
 * nests by reference count and restores the exact inline styles it replaced.
 *
 * No-ops when there is no DOM (server rendering).
 */

interface LockState {
  count: number;
  previous: {
    overflow: string;
    paddingRight: string;
    paddingLeft: string;
    scrollbarGutter: string;
  } | null;
}

const state: LockState = { count: 0, previous: null };

function scrollbarWidth(html: HTMLElement): number {
  if (!canUseDOM) return 0;
  return window.innerWidth - html.clientWidth;
}

/**
 * Lock scrolling on the document element. Call once per overlay that opens;
 * nested calls are reference-counted so the page only unlocks when the last
 * holder releases. Returns a function that releases this one lock.
 */
export function lockScroll(): () => void {
  if (!canUseDOM) return () => {};

  const html = window.document.documentElement;
  if (state.count === 0) {
    // `overflow: hidden` plus a stable scrollbar gutter is the modern,
    // shift-free, JS-light path. Only where it is unsupported do we hide the
    // overflow and manually pad for the removed scrollbar.
    const supportsGutter = supportsScrollbarGutter();
    const gap = scrollbarWidth(html);

    state.previous = {
      overflow: html.style.overflow,
      paddingRight: html.style.paddingRight,
      paddingLeft: html.style.paddingLeft,
      scrollbarGutter: html.style.scrollbarGutter,
    };

    html.style.overflow = 'hidden';
    if (supportsGutter) {
      html.style.scrollbarGutter = 'stable';
    } else if (gap > 0) {
      // Compensate only when a scrollbar was actually removed, on the inline-end
      // edge for the document's writing direction.
      const dir = window.getComputedStyle(html).direction;
      const prop = dir === 'rtl' ? 'paddingLeft' : 'paddingRight';
      const current = Number.parseFloat(window.getComputedStyle(html)[prop]) || 0;
      html.style[prop] = `${current + gap}px`;
    }
  }
  state.count += 1;

  let released = false;
  return function unlock(): void {
    if (released) return;
    released = true;
    state.count = Math.max(0, state.count - 1);
    if (state.count === 0 && state.previous !== null) {
      html.style.overflow = state.previous.overflow;
      html.style.paddingRight = state.previous.paddingRight;
      html.style.paddingLeft = state.previous.paddingLeft;
      html.style.scrollbarGutter = state.previous.scrollbarGutter;
      state.previous = null;
    }
  };
}

/** @internal test hook, report the active lock count. */
export function __scrollLockCountForTests(): number {
  return state.count;
}
