import { queryIncludingRoot } from '../internal/query.ts';

/**
 * Switch: pointer drag for `[role="switch"]` checkboxes.
 *
 * A native checkbox with `role="switch"` already carries the whole
 * contract — keyboard, form state, screen readers. This module adds the
 * one affordance the platform cannot express: press the thumb, drag, watch
 * it follow the pointer, and have the value commit (or revert) on release.
 *
 * Markup contract (opt-in, one attribute):
 *
 * ```html
 * <input type="checkbox" role="switch" data-tlx-switch checked>
 * ```
 *
 * Behavior:
 *
 * - A plain click or Space/Enter press toggles exactly as before; the
 *   module never intercepts them.
 * - Pressing and moving past a few pixels starts a drag. While dragging
 *   the module publishes `data-tlx-dragging` plus a
 *   `--tlx-switch-progress` custom property (0 at the inline-start rest
 *   position, 1 at the inline-end one, RTL-aware) on the input, and the
 *   visual state tracks the thumb across the midpoint; the consumer's
 *   stylesheet maps the variable onto the thumb.
 * - On release the value commits where the thumb sits, with a real
 *   `change` event when it differs from the pre-drag value so scripts and
 *   screen readers hear it like any other toggle. A click that follows a
 *   drag is suppressed so the native toggle cannot undo the decision the
 *   pointer just made, and a cancelled pointer restores the pre-drag
 *   value.
 */

const DRAG_THRESHOLD_PX = 4;

interface SwitchDrag {
  pointerId: number;
  startX: number;
  track: DOMRect;
  dragging: boolean;
  wasChecked: boolean;
}

function bindSwitch(input: HTMLInputElement): void {
  let drag: SwitchDrag | undefined;
  let suppressClick = false;

  const progressOf = (clientX: number, track: DOMRect): number => {
    const raw = (clientX - track.left) / track.width;
    const rtl = getComputedStyle(input).direction === 'rtl';
    return Math.min(1, Math.max(0, rtl ? 1 - raw : raw));
  };

  const publish = (progress: number): void => {
    input.style.setProperty('--tlx-switch-progress', progress.toFixed(3));
  };

  const release = (): void => {
    input.removeAttribute('data-tlx-dragging');
    input.style.removeProperty('--tlx-switch-progress');
    drag = undefined;
  };

  input.addEventListener('pointerdown', (event) => {
    if (input.disabled || event.button !== 0 || event.isPrimary === false || drag !== undefined) return;
    if (typeof input.setPointerCapture === 'function' && event.pointerId !== undefined) {
      try {
        input.setPointerCapture(event.pointerId);
      } catch {
        // A gone pointer must not break the interaction.
      }
    }
    drag = {
      pointerId: event.pointerId ?? -1,
      startX: event.clientX,
      track: input.getBoundingClientRect(),
      dragging: false,
      wasChecked: input.checked,
    };
  });

  input.addEventListener('pointermove', (event) => {
    if (drag === undefined || (event.pointerId !== undefined && event.pointerId !== drag.pointerId)) return;
    if (!drag.dragging && Math.abs(event.clientX - drag.startX) <= DRAG_THRESHOLD_PX) {
      return; // a stationary press is still a click
    }
    drag.dragging = true;
    input.setAttribute('data-tlx-dragging', '');
    const progress = progressOf(event.clientX, drag.track);
    publish(progress);
    // The visual state tracks the thumb across the midpoint while dragging;
    // the change event waits for the release.
    input.checked = progress >= 0.5;
  });

  const commit = (event: PointerEvent): void => {
    if (drag === undefined || (event.pointerId !== undefined && event.pointerId !== drag.pointerId)) return;
    const { dragging, wasChecked } = drag;
    const progress = progressOf(event.clientX, drag.track);
    release();
    if (!dragging) return; // plain press: the native click toggles

    suppressClick = true;
    input.ownerDocument.defaultView?.setTimeout(() => { suppressClick = false; }, 0);
    input.checked = progress >= 0.5;
    if (input.checked !== wasChecked) {
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  input.addEventListener('pointerup', commit);
  input.addEventListener('pointercancel', () => {
    if (drag === undefined) return;
    const { wasChecked } = drag;
    release();
    input.checked = wasChecked;
  });
  input.addEventListener('lostpointercapture', () => {
    if (drag === undefined) return;
    const { wasChecked } = drag;
    release();
    input.checked = wasChecked;
  });

  // After a drag the browser still dispatches the click the press began;
  // let it do everything else (focus, labels) but not toggle the value.
  input.addEventListener('click', (event) => {
    if (!suppressClick) return;
    suppressClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  });
}

function initSwitches(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  for (const input of queryIncludingRoot<HTMLInputElement>(root, 
    'input[type="checkbox"][role="switch"][data-tlx-switch]',
  )) {
    if (input.dataset.tlxSwitchBound === 'true') continue;
    input.dataset.tlxSwitchBound = 'true';
    bindSwitch(input);
  }
}

export { initSwitches };
