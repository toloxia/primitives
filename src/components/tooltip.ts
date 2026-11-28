/**
 * Tooltips: delayed show for [role="tooltip"] hints addressed by
 * aria-describedby. pointerenter/focus on the trigger shows after 120ms;
 * leave/blur hides; Escape dismisses and pauses re-show until the next
 * focus (WCAG 1.4.13). The tooltip carries data-state="open|closed".
 */
const SHOW_DELAY_MS = 120;

function initTooltips(root: ParentNode = document): void {
  for (const tip of root.querySelectorAll<HTMLElement>('[role="tooltip"]')) {
    const host = tip.parentElement;
    if (host === null || host.dataset.tlxTooltipBound === 'true') continue;
    host.dataset.tlxTooltipBound = 'true';
    const id = tip.id;
    const triggers = id === '' ? [] : [...host.querySelectorAll<HTMLElement>(`[aria-describedby="${id}"]`)];
    if (triggers.length === 0) continue;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let paused = false;
    const show = () => {
      if (paused) return;
      tip.setAttribute('data-state', 'open');
    };
    const showSoon = () => {
      if (timer !== undefined) clearTimeout(timer);
      timer = setTimeout(show, SHOW_DELAY_MS);
    };
    const hide = () => {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
      tip.setAttribute('data-state', 'closed');
    };

    for (const trigger of triggers) {
      trigger.addEventListener('pointerenter', showSoon);
      trigger.addEventListener('pointerleave', hide);
      trigger.addEventListener('focus', showSoon);
      trigger.addEventListener('blur', hide);
    }
    host.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      paused = true;
      hide();
    });
    trigger0: for (const trigger of triggers) {
      trigger.addEventListener('focus', () => {
        paused = false;
      });
      break trigger0;
    }
    triggers[0]?.addEventListener('focus', () => {
      paused = false;
    });
    tip.setAttribute('data-state', 'closed');
  }
}

export { initTooltips };
