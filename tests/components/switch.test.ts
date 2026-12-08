import { afterEach, describe, expect, it } from 'vitest';

import { initSwitches } from '@primitives/components/switch';

function fixture(): HTMLInputElement {
  document.body.innerHTML = `
    <label>
      Public profile
      <input type="checkbox" role="switch" data-tlx-switch />
    </label>
  `;
  return document.querySelector<HTMLInputElement>('input[role="switch"]')!;
}

/** jsdom has no pointer engine: MouseEvent carries the geometry fields the module reads. */
function pointer(type: string, x: number, id = 1): MouseEvent {
  return new MouseEvent(type, { bubbles: true, clientX: x, pointerId: id } as MouseEventInit);
}

describe('switch', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('a plain click still toggles natively with a real change event', () => {
    const input = fixture();
    initSwitches();

    const changes: Event[] = [];
    input.addEventListener('change', (e) => changes.push(e));
    input.click();

    expect(input.checked).toBe(true);
    expect(changes).toHaveLength(1);
    expect(input.hasAttribute('data-tlx-dragging')).toBe(false);
  });

  it('a drag past the midpoint commits on release and suppresses the click', () => {
    const input = fixture();
    initSwitches();
    // 40px track: rect from 100..140; press at 104 (thumb near start).
    input.getBoundingClientRect = () =>
      ({ left: 100, width: 40, top: 0, height: 24, right: 140, bottom: 24, x: 100, y: 0 } as DOMRect);

    const changes: Event[] = [];
    input.addEventListener('change', (e) => changes.push(e));

    input.dispatchEvent(pointer('pointerdown', 104));
    input.dispatchEvent(pointer('pointermove', 130)); // well past the threshold and midpoint
    expect(input.getAttribute('data-tlx-dragging')).toBe('');
    expect(input.checked).toBe(true); // live midpoint preview

    input.dispatchEvent(pointer('pointerup', 130));
    expect(input.checked).toBe(true);
    expect(changes).toHaveLength(1);
    expect(input.hasAttribute('data-tlx-dragging')).toBe(false);
    expect(input.style.getPropertyValue('--tlx-switch-progress')).toBe('');

    // the click the drag began must not undo the committed value
    input.click();
    expect(input.checked).toBe(true);
    expect(changes).toHaveLength(1);
  });

  it('a drag that stays before the midpoint reverts to the pre-drag value', () => {
    const input = fixture();
    input.checked = true;
    initSwitches();
    input.getBoundingClientRect = () =>
      ({ left: 100, width: 40, top: 0, height: 24, right: 140, bottom: 24, x: 100, y: 0 } as DOMRect);

    const changes: Event[] = [];
    input.addEventListener('change', (e) => changes.push(e));

    input.dispatchEvent(pointer('pointerdown', 134));
    input.dispatchEvent(pointer('pointermove', 110)); // dragged back before the midpoint
    input.dispatchEvent(pointer('pointerup', 110));

    expect(input.checked).toBe(false); // (110-100)/40 = 0.25 → commits unchecked
    expect(changes).toHaveLength(1);
  });

  it('a cancelled drag restores the pre-drag value', () => {
    const input = fixture();
    initSwitches();
    input.getBoundingClientRect = () =>
      ({ left: 100, width: 40, top: 0, height: 24, right: 140, bottom: 24, x: 100, y: 0 } as DOMRect);

    input.dispatchEvent(pointer('pointerdown', 104));
    input.dispatchEvent(pointer('pointermove', 130));
    input.dispatchEvent(pointer('pointercancel', 130));

    expect(input.checked).toBe(false);
    expect(input.hasAttribute('data-tlx-dragging')).toBe(false);
  });

  it('a drag on an already-checked switch back to the start unchecks it', () => {
    const input = fixture();
    input.checked = true;
    initSwitches();
    input.getBoundingClientRect = () =>
      ({ left: 100, width: 40, top: 0, height: 24, right: 140, bottom: 24, x: 100, y: 0 } as DOMRect);

    const changes: Event[] = [];
    input.addEventListener('change', (e) => changes.push(e));

    input.dispatchEvent(pointer('pointerdown', 136));
    input.dispatchEvent(pointer('pointermove', 104));
    input.dispatchEvent(pointer('pointerup', 104));

    expect(input.checked).toBe(false);
    expect(changes).toHaveLength(1);
  });
  it('restores the original value when pointer capture is lost during a drag', () => {
    const input = fixture();
    initSwitches();
    input.getBoundingClientRect = () => ({ left: 100, width: 40 } as DOMRect);
    input.dispatchEvent(pointer('pointerdown', 104));
    input.dispatchEvent(pointer('pointermove', 130));
    input.dispatchEvent(pointer('lostpointercapture', 130));
    expect(input.checked).toBe(false);
    expect(input.hasAttribute('data-tlx-dragging')).toBe(false);
  });

  it('does not drag when disabled or on a secondary mouse button', () => {
    const input = fixture();
    initSwitches();
    input.getBoundingClientRect = () => ({ left: 100, width: 40 } as DOMRect);
    input.disabled = true;
    input.dispatchEvent(pointer('pointerdown', 104));
    input.dispatchEvent(pointer('pointermove', 130));
    expect(input.checked).toBe(false);
    input.disabled = false;
    input.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 2, clientX: 104 }));
    input.dispatchEvent(pointer('pointermove', 130));
    expect(input.checked).toBe(false);
  });

});
