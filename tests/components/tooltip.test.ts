import { afterEach, describe, expect, it, vi } from 'vitest';

import { initTooltips } from '@primitives/components/tooltip';

describe('tooltip', () => {
  it('dismisses a hover tooltip with Escape when focus is elsewhere', () => {
    vi.useFakeTimers();
    document.body.innerHTML = '<button id="elsewhere">Other</button><div><button aria-describedby="tip">Help</button><span role="tooltip" id="tip">Hint</span></div>';
    initTooltips();
    document.getElementById('elsewhere')!.focus();
    document.querySelector('[aria-describedby]')!.dispatchEvent(new Event('pointerenter'));
    vi.advanceTimersByTime(120);
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.getElementById('tip')!.dataset.state).toBe('closed');
  });
  afterEach(() => vi.useRealTimers());
  it('shows after the delay on focus and hides on blur', async () => {
    document.body.innerHTML =
      '<div><button aria-describedby="tip-1">Hover</button><span role="tooltip" id="tip-1">Hint</span></div>';
    initTooltips();

    const tip = document.getElementById('tip-1')!;
    expect(tip.getAttribute('data-state')).toBe('closed');
    document.querySelector('button')!.dispatchEvent(new Event('focus'));
    await new Promise((resolve) => setTimeout(resolve, 220));
    expect(tip.getAttribute('data-state')).toBe('open');
    document.querySelector('button')!.dispatchEvent(new Event('blur'));
    expect(tip.getAttribute('data-state')).toBe('closed');
  });

  it('Escape dismisses and pauses re-show until the next focus', async () => {
    document.body.innerHTML =
      '<div><button aria-describedby="tip-2">Hover</button><span role="tooltip" id="tip-2">Hint</span></div>';
    initTooltips();

    const button = document.querySelector('button')!;
    const tip = document.getElementById('tip-2')!;
    button.dispatchEvent(new Event('focus'));
    await new Promise((resolve) => setTimeout(resolve, 220));
    button.parentElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(tip.getAttribute('data-state')).toBe('closed');
    button.dispatchEvent(new Event('pointerenter'));
    await new Promise((resolve) => setTimeout(resolve, 220));
    expect(tip.getAttribute('data-state')).toBe('closed');
    button.dispatchEvent(new Event('focus'));
    await new Promise((resolve) => setTimeout(resolve, 220));
    expect(tip.getAttribute('data-state')).toBe('open');
  });

  it('is idempotent per host', async () => {
    document.body.innerHTML =
      '<div><button aria-describedby="tip-3">Hover</button><span role="tooltip" id="tip-3">Hint</span></div>';
    initTooltips();
    initTooltips();
    const tip = document.getElementById('tip-3')!;
    document.querySelector('button')!.dispatchEvent(new Event('focus'));
    await new Promise((resolve) => setTimeout(resolve, 220));
    expect(tip.getAttribute('data-state')).toBe('open');
  });
  it('remains visible while the pointer moves from trigger to tooltip', () => {
    vi.useFakeTimers();
    document.body.innerHTML = '<div><button aria-describedby="tip">Help</button><span role="tooltip" id="tip">Hint</span></div>';
    initTooltips();
    const button = document.querySelector('button')!;
    const tip = document.getElementById('tip')!;
    button.dispatchEvent(new Event('pointerenter'));
    vi.advanceTimersByTime(120);
    button.dispatchEvent(new Event('pointerleave'));
    tip.dispatchEvent(new Event('pointerenter'));
    vi.advanceTimersByTime(200);
    expect(tip.dataset.state).toBe('open');
    tip.dispatchEvent(new Event('pointerleave'));
    vi.advanceTimersByTime(200);
    expect(tip.dataset.state).toBe('closed');
  });

  it('supports a tooltip among multiple description references', () => {
    vi.useFakeTimers();
    document.body.innerHTML = '<div><button aria-describedby="help tip">Help</button><span role="tooltip" id="tip">Hint</span></div>';
    initTooltips();
    document.querySelector('button')!.dispatchEvent(new Event('focus'));
    vi.advanceTimersByTime(120);
    expect(document.getElementById('tip')!.dataset.state).toBe('open');
  });

});
