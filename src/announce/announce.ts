import { canUseDOM } from '@primitives/internal/env';

/**
 * Announcement politeness: `'polite'` waits for the current utterance to
 * finish; `'assertive'` interrupts it (reserved for errors and time-critical
 * messages).
 */
export type AnnouncePoliteness = 'polite' | 'assertive';

/**
 * Options for {@link announce}.
 */
export interface AnnounceOptions {
  /**
   * Whether the announcement interrupts the current utterance. Defaults to
   * `'polite'`.
   */
  politeness?: AnnouncePoliteness;

  /**
   * How long the message stays in the region before it is cleared, so a
   * later identical message is still a change worth announcing. Defaults to
   * 5000 ms.
   */
  timeout?: number;
}

interface AnnouncerRegion {
  element: HTMLDivElement;
  resetTimer: ReturnType<typeof setTimeout> | null;
}

interface Announcer {
  polite: AnnouncerRegion | null;
  assertive: AnnouncerRegion | null;
}

// Singleton regions, created lazily on first `announce` call and kept in
// the document so they predate every message they announce.
const announcer: Announcer = { polite: null, assertive: null };

function getRegion(document: Document, politeness: AnnouncePoliteness): AnnouncerRegion {
  const existing = announcer[politeness];
  if (existing !== null && existing.element.isConnected) {
    return existing;
  }
  const element = document.createElement('div');
  element.setAttribute('data-toloxia-announcer', politeness);
  element.setAttribute('aria-live', politeness);
  element.setAttribute('aria-atomic', 'true');
  element.style.position = 'absolute';
  element.style.border = '0';
  element.style.width = '1px';
  element.style.height = '1px';
  element.style.padding = '0';
  element.style.margin = '-1px';
  element.style.overflow = 'hidden';
  element.style.clip = 'rect(0, 0, 0, 0)';
  element.style.whiteSpace = 'nowrap';
  document.body.appendChild(element);
  const region: AnnouncerRegion = { element, resetTimer: null };
  announcer[politeness] = region;
  return region;
}

/**
 * Announces a message to assistive technology through a hidden singleton
 * live region, without moving focus.
 *
 * The regions are created lazily and persist for the page's lifetime, so
 * they always exist before the first announcement (the precondition for
 * reliable announcements, a live region inserted in the same DOM mutation
 * as its text is not announced by several engines, which is exactly why
 * this foundation exists for components like the toast viewport).
 *
 * No-ops when there is no DOM (server rendering).
 *
 * @example
 * ```tsx
 * announce('3 files uploaded');
 * announce('Upload failed', { politeness: 'assertive' });
 * ```
 */
export function announce(message: string, options: AnnounceOptions = {}): void {
  if (!canUseDOM) {
    return;
  }
  const { politeness = 'polite', timeout = 5000 } = options;
  const document = window.document;
  const region = getRegion(document, politeness);

  // Clearing first, then setting on the next frame, makes an identical
  // message a real text change, identical text alone is not announced.
  // rAF never fires while the tab is hidden (throttled to never), so hidden
  // tabs fall back to a plain timeout, a background "upload finished"
  // announcement must not wait for the tab to become visible.
  region.element.textContent = '';
  const nextFrame =
    !document.hidden && typeof window.requestAnimationFrame === 'function'
      ? (callback: () => void) => window.requestAnimationFrame(callback)
      : (callback: () => void) => window.setTimeout(callback, 0);
  nextFrame(() => {
    region.element.textContent = message;
    if (region.resetTimer !== null) {
      clearTimeout(region.resetTimer);
    }
    region.resetTimer = setTimeout(() => {
      region.element.textContent = '';
      region.resetTimer = null;
    }, timeout);
  });
}

/** @internal test hook, resets the singleton regions. */
export function __resetAnnouncerForTests(): void {
  for (const key of ['polite', 'assertive'] as const) {
    const region = announcer[key];
    if (region !== null) {
      if (region.resetTimer !== null) {
        clearTimeout(region.resetTimer);
      }
      region.element.remove();
      announcer[key] = null;
    }
  }
}
