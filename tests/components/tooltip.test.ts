import { describe, expect, it } from 'vitest';

import { initTooltips } from '@primitives/components/tooltip';

describe('tooltip', () => {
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
});
