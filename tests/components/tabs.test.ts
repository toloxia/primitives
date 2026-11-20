import { describe, expect, it } from 'vitest';

import { initTabs } from '@primitives/components/tabs';

function fixture(): { list: HTMLElement; panelOne: HTMLElement; panelTwo: HTMLElement } {
  document.body.innerHTML = `
    <div role="tablist" data-tlx-tabs>
      <button role="tab" id="t1" data-value="one">First</button>
      <button role="tab" id="t2" data-value="two">Second</button>
    </div>
    <div role="tabpanel" id="t1-panel">One</div>
    <div role="tabpanel" id="t2-panel">Two</div>
  `;
  const list = document.querySelector<HTMLElement>('[role="tablist"]')!;
  return {
    list,
    panelOne: document.getElementById('t1-panel')!,
    panelTwo: document.getElementById('t2-panel')!,
  };
}

describe('tabs', () => {
  it('selects the first tab and wires the panel pairs', () => {
    const { list, panelOne, panelTwo } = fixture();
    initTabs();

    expect(list.querySelector('#t1')!.getAttribute('aria-selected')).toBe('true');
    expect(panelOne.hasAttribute('hidden')).toBe(false);
    expect(panelTwo.hasAttribute('hidden')).toBe(true);
    expect(document.getElementById('t1')!.getAttribute('aria-controls')).toBe('t1-panel');
    expect(panelOne.getAttribute('aria-labelledby')).toBe('t1');
  });

  it('moves and activates on arrow keys (automatic activation)', () => {
    const { list, panelTwo } = fixture();
    initTabs();

    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

    expect(document.getElementById('t2')!.getAttribute('aria-selected')).toBe('true');
    expect(panelTwo.hasAttribute('hidden')).toBe(false);
    expect(document.activeElement?.id).toBe('t2');
  });

  it('moves focus without activating in manual mode', () => {
    const { list } = fixture();
    list.dataset.activation = 'manual';
    initTabs();

    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

    expect(document.getElementById('t2')!.getAttribute('aria-selected')).toBe('false');
    expect(document.getElementById('t2')!.getAttribute('tabindex')).toBe('0');
    expect(document.activeElement?.id).toBe('t2');
  });

  it('selects on click and mirrors data-value', () => {
    const { list } = fixture();
    initTabs();

    document.getElementById('t2')!.click();

    expect(list.dataset.value).toBe('two');
    expect(document.getElementById('t1')!.getAttribute('aria-selected')).toBe('false');
  });

  it('wraps from the last tab back to the first', () => {
    fixture();
    initTabs();
    document.getElementById('t2')!.click();

    const list = document.querySelector<HTMLElement>('[role="tablist"]')!;
    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

    expect(document.activeElement?.id).toBe('t1');
  });
});
