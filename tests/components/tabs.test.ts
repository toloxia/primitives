import { describe, expect, it, vi } from 'vitest';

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

  it('returns the tab stop to the selected tab after leaving a manual list', () => {
    const { list } = fixture();
    list.dataset.activation = 'manual';
    const outside = document.createElement('button');
    document.body.append(outside);
    initTabs();
    const first = document.getElementById('t1')!;
    const second = document.getElementById('t2')!;
    first.focus();
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(second);
    outside.focus();
    expect(first.tabIndex).toBe(0);
    expect(second.tabIndex).toBe(-1);
    expect(first.getAttribute('aria-selected')).toBe('true');
  });

  it('emits a change only when selection actually changes', () => {
    const { list } = fixture();
    initTabs();
    const onChange = vi.fn();
    list.addEventListener('tlx:change', onChange);
    document.getElementById('t1')!.click();
    document.getElementById('t1')!.click();
    expect(onChange).not.toHaveBeenCalled();
    document.getElementById('t2')!.click();
    document.getElementById('t2')!.click();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('does not change tabs when activation was cancelled', () => {
    const { list } = fixture();
    initTabs();
    const second = document.getElementById('t2')!;
    second.addEventListener('click', (event) => event.preventDefault());
    second.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(list.dataset.value).toBe('one');
    expect(second.getAttribute('aria-selected')).toBe('false');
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
  it('uses authored aria-controls to find and switch panels', () => {
    document.body.innerHTML = '<div role="tablist" data-tlx-tabs><button role="tab" id="first" aria-controls="panel-a">A</button><button role="tab" id="second" aria-controls="panel-b">B</button></div><section role="tabpanel" id="panel-a">A</section><section role="tabpanel" id="panel-b">B</section>';
    initTabs();
    expect(document.getElementById('panel-a')!.hidden).toBe(false);
    expect(document.getElementById('panel-b')!.hidden).toBe(true);
    document.getElementById('second')!.click();
    expect(document.getElementById('panel-a')!.hidden).toBe(true);
    expect(document.getElementById('panel-b')!.hidden).toBe(false);
  });

  it('does not intercept modified or already handled keyboard shortcuts', () => {
    const { list } = fixture();
    initTabs();
    const event = new KeyboardEvent('keydown', { key: 'ArrowRight', ctrlKey: true, bubbles: true, cancelable: true });
    list.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(list.dataset.value).toBe('one');
  });
});
