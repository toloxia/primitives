import { queryIncludingRoot } from '../internal/query.ts';

/**
 * Tooltips: delayed show for [role="tooltip"] hints addressed by
 * aria-describedby. pointerenter/focus on the trigger shows after 120ms;
 * leave/blur hides; Escape dismisses until the pointer leaves or focus
 * returns (WCAG 1.4.13). The tooltip carries data-state="open|closed".
 */
const SHOW_DELAY_MS = 120;

function initTooltips(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  for (const tip of queryIncludingRoot<HTMLElement>(root, '[role="tooltip"]')) {
    const host = tip.parentElement;
    if (host === null || tip.dataset.tlxTooltipBound === 'true') continue;
    const id = tip.id;
    const triggers = id === '' ? [] : [...host.querySelectorAll<HTMLElement>('[aria-describedby]')]
      .filter((trigger) => (trigger.getAttribute('aria-describedby') ?? '').split(/\s+/).includes(id));
    if (triggers.length === 0) continue;
    tip.dataset.tlxTooltipBound = 'true';

    let showTimer: ReturnType<typeof setTimeout> | undefined;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let paused = false;
    let hovered = false;
    let focused = false;
    const cancelHide = () => {
      if (hideTimer !== undefined) clearTimeout(hideTimer);
      hideTimer = undefined;
    };
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      paused = true;
      hide();
    };
    const hide = () => {
      tip.ownerDocument.removeEventListener('keydown', dismissOnEscape, true);
      if (showTimer !== undefined) clearTimeout(showTimer);
      showTimer = undefined;
      cancelHide();
      tip.setAttribute('data-state', 'closed');
    };
    const showSoon = () => {
      cancelHide();
      if (paused) return;
      tip.ownerDocument.addEventListener('keydown', dismissOnEscape, true);
      if (showTimer !== undefined) clearTimeout(showTimer);
      showTimer = setTimeout(() => {
        showTimer = undefined;
        if (!paused) tip.setAttribute('data-state', 'open');
      }, SHOW_DELAY_MS);
    };
    const hideSoon = () => {
      cancelHide();
      hideTimer = setTimeout(() => {
        hideTimer = undefined;
        if (!hovered && !focused) {
          hide();
          paused = false;
        }
      }, SHOW_DELAY_MS);
    };

    for (const trigger of triggers) {
      trigger.addEventListener('pointerenter', () => { hovered = true; showSoon(); });
      trigger.addEventListener('pointerleave', () => { hovered = false; hideSoon(); });
      trigger.addEventListener('focus', () => { focused = true; paused = false; showSoon(); });
      trigger.addEventListener('blur', () => { focused = false; if (!hovered) hide(); });
    }
    tip.addEventListener('pointerenter', () => { hovered = true; cancelHide(); });
    tip.addEventListener('pointerleave', () => { hovered = false; hideSoon(); });
    tip.setAttribute('data-state', 'closed');
  }
}

export { initTooltips };
