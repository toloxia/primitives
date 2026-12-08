import { queryIncludingRoot } from '../internal/query.ts';

/**
 * Resizable: pointer and keyboard sizing between panels split by a handle.
 *
 * Markup contract:
 *
 * ```html
 * <tlx-resizable data-tlx-direction="horizontal">
 *   <div data-tlx-panel style="width: 240px">Sidebar</div>
 *   <tlx-resizable-handle aria-label="Resize sidebar" aria-controls="panel-id"
 *                         aria-valuenow="240" aria-valuemin="160"
 *                         aria-valuemax="480"></tlx-resizable-handle>
 *   <div data-tlx-panel id="panel-id">Editor</div>
 * </tlx-resizable>
 * ```
 *
 * The handle drags the *previous* sibling panel's inline size (width when
 * horizontal, height when vertical), clamped to `aria-valuemin`/`max`,
 * mirrors the size into `aria-valuenow`, and marks `data-state="dragging"`
 * while the pointer is down. Arrow keys resize by 16 px (Shift: 48 px).
 * With `data-tlx-resize-percent` on the container, ARIA values are 0–100
 * percentages of usable panel space and arrows move by two percentage points.
 * This mode requires exactly two direct panels and one direct handle between
 * them; containers with another shape are not bound in percentage mode.
 */

import { clampNumber } from './shared.ts';

const ARROW_STEP = 16;
const ARROW_STEP_LARGE = 48;

function initResizables(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  for (const container of queryIncludingRoot<HTMLElement>(root, 'tlx-resizable, [data-tlx-resizable]')) {
    if (container.dataset.tlxResizableBound === 'true') continue;
    const percentMode = container.hasAttribute('data-tlx-resize-percent');
    const children = container.children;
    if (percentMode && (children.length !== 3 || !children[1]?.matches('tlx-resize-handle, tlx-resizable-handle, [data-tlx-handle]'))) continue;
    container.dataset.tlxResizableBound = 'true';

    const horizontal = container.dataset.tlxDirection !== 'vertical';

    for (const handle of container.querySelectorAll<HTMLElement>('tlx-resize-handle, tlx-resizable-handle, [data-tlx-handle]')) {
      const panel = handle.previousElementSibling;
      if (!(panel instanceof HTMLElement)) continue;

      const size = () => (horizontal ? panel.offsetWidth : panel.offsetHeight);
      const available = () => {
        const style = getComputedStyle(container);
        const number = (value: string) => Number.parseFloat(value) || 0;
        const outerSize = horizontal ? container.clientWidth : container.clientHeight;
        const padding = horizontal ? number(style.paddingLeft) + number(style.paddingRight) : number(style.paddingTop) + number(style.paddingBottom);
        const gap = number(horizontal ? style.columnGap : style.rowGap);
        const handleSize = horizontal ? handle.offsetWidth : handle.offsetHeight;
        return Math.max(0, outerSize - padding - handleSize - 2 * gap);
      };
      const min = () => percentMode ? available() * Number(handle.getAttribute('aria-valuemin') ?? 0) / 100 : Number(handle.getAttribute('aria-valuemin') ?? 0);
      const max = () => percentMode ? available() * Number(handle.getAttribute('aria-valuemax') ?? 100) / 100 : Number(handle.getAttribute('aria-valuemax') ?? Number.MAX_SAFE_INTEGER);
      const value = (px: number) => percentMode ? Math.round(available() > 0 ? px / available() * 100 : 0) : Math.round(px);

      let lastExpanded = size();
      const apply = (px: number) => {
        const clamped = clampNumber(px, min(), max());
        if (clamped > min()) lastExpanded = clamped;
        if (horizontal) panel.style.width = `${Math.round(clamped)}px`;
        else panel.style.height = `${Math.round(clamped)}px`;
        if (percentMode) handle.dataset.tlxResizeFraction = String(available() > 0 ? clamped / available() : 0);
        handle.setAttribute('aria-valuenow', String(value(clamped)));
      };

      if (percentMode && typeof ResizeObserver !== 'undefined') {
        let fraction = available() > 0 ? Math.max(0, Math.min(1, size() / available())) : undefined;
        if (fraction !== undefined) handle.dataset.tlxResizeFraction = String(fraction);
        const observer = new ResizeObserver(() => {
          if (!container.isConnected) { observer.disconnect(); return; }
          const stored = handle.dataset.tlxResizeFraction;
          if (stored !== undefined && Number.isFinite(Number(stored))) fraction = Math.max(0, Math.min(1, Number(stored)));
          if (available() > 0) {
            fraction ??= Math.max(0, Math.min(1, size() / available()));
            apply(fraction * available());
          }
        });
        observer.observe(container);
      }

      if (handle.getAttribute('aria-controls') === null && panel.id !== '') {
        handle.setAttribute('aria-controls', panel.id);
      }
      handle.setAttribute('aria-valuenow', String(value(size())));
      handle.setAttribute('aria-orientation', horizontal ? 'vertical' : 'horizontal');

      handle.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || event.isPrimary === false || handle.hasAttribute('data-state')) return;
        if (typeof handle.setPointerCapture !== 'function') return;
        try {
          handle.setPointerCapture(event.pointerId);
        } catch {
          return;
        }
        event.preventDefault();
        handle.setAttribute('data-state', 'dragging');
        // Measure from the starting pointer and panel size so every handle
        // works independently, including when panels have gaps or padding.
        const startSize = size();
        const startPointer = horizontal ? event.clientX : event.clientY;
        const rtl = horizontal && getComputedStyle(container).direction === 'rtl';

        const onMove = (move: PointerEvent) => {
          if (move.pointerId !== event.pointerId) return;
          const position = horizontal ? move.clientX : move.clientY;
          const delta = position - startPointer;
          apply(startSize + (rtl ? -delta : delta));
        };
        const finish = () => {
          handle.removeAttribute('data-state');
          handle.removeEventListener('pointermove', onMove);
          handle.removeEventListener('pointerup', onUp);
          handle.removeEventListener('pointercancel', onCancel);
          handle.removeEventListener('lostpointercapture', onUp);
          handle.ownerDocument.removeEventListener('keydown', onEscape, true);
        };
        const onUp = (up: PointerEvent) => {
          if (up.pointerId !== event.pointerId) return;
          finish();
        };
        const onCancel = (cancel: PointerEvent) => {
          if (cancel.pointerId !== event.pointerId) return;
          if (percentMode) apply(startSize);
          finish();
        };
        const onEscape = (key: KeyboardEvent) => {
          if (!percentMode || key.key !== 'Escape') return;
          key.preventDefault();
          apply(startSize);
          finish();
          if (handle.hasPointerCapture?.(event.pointerId)) handle.releasePointerCapture(event.pointerId);
        };
        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', onUp);
        handle.addEventListener('pointercancel', onCancel);
        handle.addEventListener('lostpointercapture', onUp);
        if (percentMode) handle.ownerDocument.addEventListener('keydown', onEscape, true);
      });

      handle.addEventListener('keydown', (event) => {
        if (percentMode && (event.key === 'Home' || event.key === 'End')) {
          event.preventDefault();
          apply(event.key === 'Home' ? min() : max());
          return;
        }
        if (percentMode && event.key === 'Enter') return;
        if (event.key === 'Enter') {
          event.preventDefault();
          apply(size() <= min() ? lastExpanded : min());
          return;
        }
        const keyboardStep = percentMode ? available() * 0.02 : ARROW_STEP;
        const largeStep = percentMode ? keyboardStep : ARROW_STEP_LARGE;
        const step =
          event.key === (horizontal ? 'ArrowRight' : 'ArrowDown')
            ? event.shiftKey
              ? largeStep
              : keyboardStep
            : event.key === (horizontal ? 'ArrowLeft' : 'ArrowUp')
              ? event.shiftKey
                ? -largeStep
                : -keyboardStep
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
