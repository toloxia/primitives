/**
 * Resizable: pointer and keyboard sizing between panels split by a handle.
 *
 * Markup contract:
 *
 * ```html
 * <div data-tlx-resizable data-tlx-direction="horizontal">
 *   <div data-tlx-panel style="width: 240px">Sidebar</div>
 *   <div role="separator" tabindex="0" data-tlx-handle
 *        aria-orientation="vertical" aria-label="Resize sidebar"
 *        aria-controls="panel-id" aria-valuenow="240" aria-valuemin="160"
 *        aria-valuemax="480"></div>
 *   <div data-tlx-panel id="panel-id">Editor</div>
 * </div>
 * ```
 *
 * The handle drags the *previous* sibling panel's inline size (width when
 * horizontal, height when vertical), clamped to `aria-valuemin`/`max`,
 * mirrors the size into `aria-valuenow`, and marks `data-state="dragging"`
 * while the pointer is down. Arrow keys resize by 16 px (Shift: 48 px).
 */

import { clampNumber } from './shared.ts';

const ARROW_STEP = 16;
const ARROW_STEP_LARGE = 48;

function initResizables(root: ParentNode = document): void {
  for (const container of root.querySelectorAll<HTMLElement>('tlx-resizable, [data-tlx-resizable]')) {
    if (container.dataset.tlxResizableBound === 'true') continue;
    container.dataset.tlxResizableBound = 'true';

    const horizontal = container.dataset.tlxDirection !== 'vertical';

    for (const handle of container.querySelectorAll<HTMLElement>('tlx-resize-handle, [data-tlx-handle]')) {
      const panel = handle.previousElementSibling;
      if (!(panel instanceof HTMLElement)) continue;

      const size = () => (horizontal ? panel.offsetWidth : panel.offsetHeight);
      const min = () => Number(handle.getAttribute('aria-valuemin') ?? 0);
      const max = () => Number(handle.getAttribute('aria-valuemax') ?? Number.MAX_SAFE_INTEGER);

      let lastExpanded = size();
      const apply = (px: number) => {
        const clamped = clampNumber(px, min(), max());
        if (clamped > min()) lastExpanded = clamped;
        if (horizontal) panel.style.width = `${Math.round(clamped)}px`;
        else panel.style.height = `${Math.round(clamped)}px`;
        handle.setAttribute('aria-valuenow', String(Math.round(clamped)));
      };

      if (handle.getAttribute('aria-controls') === null && panel.id !== '') {
        handle.setAttribute('aria-controls', panel.id);
      }
      handle.setAttribute('aria-valuenow', String(size()));
      handle.setAttribute('aria-orientation', horizontal ? 'vertical' : 'horizontal');

      handle.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        handle.setPointerCapture(event.pointerId);
        handle.setAttribute('data-state', 'dragging');
        // Size tracks the pointer against the container's box (not the
        // panel's drifting offsetWidth), mirrored in RTL so a drag grows
        // the panel in the direction the separator actually moves.
        const rect = container.getBoundingClientRect();
        const rtl = horizontal && getComputedStyle(container).direction === 'rtl';

        const onMove = (move: PointerEvent) => {
          if (horizontal) {
            apply(rtl ? rect.right - move.clientX : move.clientX - rect.left);
          } else {
            apply(move.clientY - rect.top);
          }
        };
        const onUp = () => {
          handle.removeAttribute('data-state');
          handle.removeEventListener('pointermove', onMove);
          handle.removeEventListener('pointerup', onUp);
          handle.removeEventListener('pointercancel', onUp);
        };
        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', onUp);
        handle.addEventListener('pointercancel', onUp);
      });

      handle.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          apply(size() <= min() ? lastExpanded : min());
          return;
        }
        const step =
          event.key === 'ArrowRight' || event.key === 'ArrowDown'
            ? event.shiftKey
              ? ARROW_STEP_LARGE
              : ARROW_STEP
            : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
              ? event.shiftKey
                ? -ARROW_STEP_LARGE
                : -ARROW_STEP
              : 0;
        if (step === 0) return;
        // RTL flips which direction means "larger" for horizontal splits.
        const rtl = horizontal && getComputedStyle(container).direction === 'rtl';
        event.preventDefault();
        apply(size() + (rtl ? -step : step));
      });
    }
  }
}

export { initResizables };
