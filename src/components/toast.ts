import { queryIncludingRoot } from '../internal/query.ts';

/**
 * Toasts: a live region plus an imperative show function. Unstyled: the
 * toaster renders plain elements and state attributes; visual design is the
 * consumer's stylesheet's job.
 *
 * Markup contract (one per document):
 *
 * ```html
 * <div data-tlx-toasts role="region" aria-label="Notifications"></div>
 * ```
 *
 * ```js
 * import { createToaster } from "@toloxia-beta/primitives/components";
 * const toast = createToaster();
 * toast.show({ title: "Saved", description: "Draft stored locally." });
 * ```
 *
 * Each toast is `[data-tlx-toast]` with `data-state="open"` until its timer
 * (5 s default; hover or focus inside pauses it) expires, then
 * `data-state="closed"` and removal after the CSS exit window. When more
 * toasts are live than the region's `max` (5 by default), the oldest are
 * not dismissed: they get `data-state="folded"`, `aria-hidden="true"`, and
 * `inert`. They unfold when a slot opens if their timer has not expired.
 * A toast containing focus stays open until focus leaves it. A
 * `[data-tlx-close]` button dismisses immediately. An optional `action`
 * renders as a button that closes the toast on click. A bound region also
 * relays `tlx:toast` CustomEvents fired on `document`, so markup-only code
 * can raise toasts without importing anything:
 *
 * ```js
 * document.dispatchEvent(
 *   new CustomEvent("tlx:toast", { detail: { title: "Copied" } }),
 * );
 * ```
 *
 * The same text goes to the live-region announcer, so screen readers hear
 * the toast even when the visual stack is scrolled away.
 */

import { announce } from '../announce/announce.ts';
import type { ToastInput, Toaster } from '../interfaces/components/toast.ts';

const DEFAULT_DURATION = 5000;

// One toaster per bound region; the document relay finds its target here.
const toasterByRegion = new WeakMap<HTMLElement, Toaster>();

function buildToast(input: ToastInput, dismiss: (element: HTMLElement) => void): HTMLElement {
  const toast = document.createElement('div');
  toast.setAttribute('data-tlx-toast', '');
  toast.setAttribute('data-state', 'open');
  // The region's announce() call is the single live-region source; marking
  // the card too would announce every toast twice.

  const title = document.createElement('p');
  title.setAttribute('data-tlx-toast-title', '');
  title.textContent = input.title;
  toast.append(title);

  if (input.description !== undefined) {
    const description = document.createElement('p');
    description.setAttribute('data-tlx-toast-description', '');
    description.textContent = input.description;
    toast.append(description);
  }

  if (input.action !== undefined) {
    const action = document.createElement('button');
    action.type = 'button';
    action.setAttribute('data-tlx-toast-action', '');
    action.textContent = input.action.label;
    action.addEventListener('click', () => {
      input.action?.onClick();
      dismiss(toast);
    });
    toast.append(action);
  }

  const close = document.createElement('button');
  close.type = 'button';
  close.setAttribute('data-tlx-close', '');
  close.setAttribute('aria-label', 'Dismiss notification');
  // Inline SVG, not a text glyph: the icon inherits currentColor and
  // matches the docs' 16px icon set.
  close.innerHTML =
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8" /></svg>';
  close.addEventListener('click', () => dismiss(toast));
  toast.append(close);

  return toast;
}

export function createToaster(options: { region?: HTMLElement; max?: number } = {}): Toaster {
  let region =
    options.region ?? document.querySelector<HTMLElement>('tlx-toasts, [data-tlx-toasts]');
  if (region === null) {
    region = document.createElement('div');
    region.setAttribute('data-tlx-toasts', '');
    region.setAttribute('role', 'region');
    region.setAttribute('aria-label', 'Notifications');
    document.body.append(region);
  }
  const existing = toasterByRegion.get(region);
  if (existing !== undefined) return existing;

  // max is the number of EXPANDED cards: beyond it, older toasts fold
  // (data-state="folded") instead of disappearing, so a burst of
  // notifications reads as a stack that can drain, not as swallowed toasts.
  const max = options.max ?? 5;
  const stack: HTMLElement[] = [];

  const applyStackStates = () => {
    const firstVisible = Math.max(0, stack.length - max);
    stack.forEach((toast, index) => {
      if (toast.getAttribute('data-state') === 'closed') return;
      // Never hide the control a person is using when a new toast arrives.
      const folded = index < firstVisible && !toast.contains(toast.ownerDocument.activeElement);
      toast.setAttribute('data-state', folded ? 'folded' : 'open');
      if (folded) {
        toast.setAttribute('aria-hidden', 'true');
        toast.setAttribute('inert', '');
      } else {
        toast.removeAttribute('aria-hidden');
        toast.removeAttribute('inert');
      }
    });
  };

  const dismiss = (toast: HTMLElement) => {
    const index = stack.indexOf(toast);
    if (index === -1) return;
    stack.splice(index, 1);
    toast.setAttribute('data-state', 'closed');
    // The element leaves after its exit transition so consumer CSS gets a
    // real animation; the timeout is the fallback for stylesheets without
    // one.
    let gone = false;
    const remove = () => {
      if (gone) return;
      gone = true;
      toast.removeEventListener('transitionend', onTransitionEnd);
      toast.remove();
      applyStackStates();
    };
    const onTransitionEnd = (event: TransitionEvent) => {
      if (event.target === toast && event.propertyName === 'opacity') remove();
    };
    toast.addEventListener('transitionend', onTransitionEnd);
    setTimeout(remove, 400);
  };

  const show = (input: ToastInput): HTMLElement => {
    const toast = buildToast(input, dismiss);
    stack.push(toast);
    region!.append(toast);
    applyStackStates();
    toast.addEventListener('focusout', () => queueMicrotask(applyStackStates));
    announce(`${input.title}${input.description === undefined ? '' : `. ${input.description}`}`);

    const total = input.duration ?? DEFAULT_DURATION;
    if (total !== Infinity) {
      let remaining = total;
      let startedAt = Date.now();
      let timer: ReturnType<typeof setTimeout> | undefined = setTimeout(
        () => dismiss(toast),
        remaining,
      );
      const pause = () => {
        if (timer !== undefined) {
          clearTimeout(timer);
          remaining -= Date.now() - startedAt;
          timer = undefined;
        }
      };
      const arm = () => {
        if (timer === undefined) {
          startedAt = Date.now();
          timer = setTimeout(() => dismiss(toast), remaining);
        }
      };
      let hovered = false;
      let focused = false;
      toast.addEventListener('pointerenter', () => {
        hovered = true;
        pause();
      });
      toast.addEventListener('pointerleave', () => {
        hovered = false;
        if (!focused) arm();
      });
      toast.addEventListener('focusin', () => {
        focused = true;
        pause();
      });
      toast.addEventListener('focusout', event => {
        if (event.relatedTarget instanceof Node && toast.contains(event.relatedTarget)) return;
        focused = false;
        if (!hovered) arm();
      });
    }

    return toast;
  };

  const toaster: Toaster = { show, region };
  toasterByRegion.set(region, toaster);
  return toaster;
}

function initToasters(
  root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document,
): void {
  if (root === undefined) return;
  for (const region of queryIncludingRoot<HTMLElement>(root, 'tlx-toasts, [data-tlx-toasts]')) {
    if (region.dataset.tlxToastsBound === 'true') continue;
    region.dataset.tlxToastsBound = 'true';
    createToaster({ region, max: 5 });
    region.addEventListener('tlx:toast', event => {
      const detail = (event as CustomEvent).detail ?? {};
      if (typeof detail.title === 'string') toasterByRegion.get(region)?.show(detail);
    });
  }

  const win = root === document ? window : (root.ownerDocument?.defaultView ?? null);
  if (win === null) return;
  const flag = win as unknown as Record<string, boolean>;
  if (flag.__tlxToastRelay === true) return;
  flag.__tlxToastRelay = true;
  win.document.addEventListener('tlx:toast', event => {
    const detail = (event as CustomEvent).detail ?? {};
    if (typeof detail.title !== 'string') return;
    // A bound region already handles events originating in its subtree.
    if (event.composedPath().some(node => node instanceof HTMLElement && toasterByRegion.has(node)))
      return;
    const region = document.querySelector<HTMLElement>('tlx-toasts, [data-tlx-toasts]');
    const toaster = region === null ? undefined : toasterByRegion.get(region);
    toaster?.show(detail);
  });
}

export { initToasters };

export type { ToastInput, Toaster } from '../interfaces/components/toast.ts';
