import { afterEach, describe, expect, it, vi } from 'vitest';

import { createToaster } from '@primitives/components/toast';
import { initToasters } from '@primitives/components/toast';

describe('toast', () => {
  afterEach(() => vi.useRealTimers());
  it('handles a bubbling event raised inside a region only once', () => {
    document.body.innerHTML = '<div data-tlx-toasts><button>Notify</button></div>';
    initToasters();
    const region = document.querySelector<HTMLElement>('[data-tlx-toasts]')!;
    region.querySelector('button')!.dispatchEvent(new CustomEvent('tlx:toast', {
      bubbles: true,
      detail: { title: 'Saved', duration: Infinity },
    }));
    expect(region.querySelectorAll('[data-tlx-toast]')).toHaveLength(1);
  });
  it('shows a toast into the bound region with open state and parts', () => {
    document.body.innerHTML =
      '<div data-tlx-toasts role="region" aria-label="Notifications"></div>';
    initToasters();

    const region = document.querySelector<HTMLElement>('[data-tlx-toasts]')!;
    region.dispatchEvent(
      new CustomEvent('tlx:toast', { detail: { title: 'Copied', description: 'To clipboard' } }),
    );

    const toast = region.querySelector<HTMLElement>('[data-tlx-toast]')!;
    expect(toast.getAttribute('data-state')).toBe('open');
    expect(toast.querySelector<HTMLElement>('[data-tlx-toast-title]')!.textContent).toBe('Copied');
    expect(toast.querySelector<HTMLElement>('[data-tlx-toast-description]')!.textContent).toBe(
      'To clipboard',
    );
  });

  it('dismisses from the close button through the closed state', () => {
    document.body.innerHTML =
      '<div data-tlx-toasts role="region" aria-label="Notifications"></div>';
    initToasters();
    const { show } = createToaster();

    const toast = show({ title: 'Saved' });
    toast.querySelector<HTMLElement>('[data-tlx-close]')!.click();

    expect(toast.getAttribute('data-state')).toBe('closed');
  });

  it('folds the oldest beyond max instead of dismissing them', () => {
    document.body.innerHTML = '';
    const { show, region } = createToaster({ max: 2, duration: undefined });

    show({ title: 'One', duration: Infinity });
    show({ title: 'Two', duration: Infinity });
    show({ title: 'Three', duration: Infinity });

    const states = Array.from(
      region.querySelectorAll<HTMLElement>('[data-tlx-toast]'),
    ).map((node) => `${node.querySelector('[data-tlx-toast-title]')!.textContent}:${node.getAttribute('data-state')}`);
    // One folded under the two newest, still in the DOM and hidden from AT.
    expect(states).toEqual(['One:folded', 'Two:open', 'Three:open']);
    expect(region.querySelector<HTMLElement>('[data-tlx-toast]')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('promotes a folded toast back to open when a newer one leaves', () => {
    document.body.innerHTML = '';
    const { show, region } = createToaster({ max: 2, duration: undefined });

    const one = show({ title: 'One', duration: Infinity });
    show({ title: 'Two', duration: Infinity });
    show({ title: 'Three', duration: Infinity });
    one.querySelector<HTMLElement>('[data-tlx-close]')!.click();

    const two = region.querySelectorAll<HTMLElement>('[data-tlx-toast]')[1]!;
    expect(two.getAttribute('data-state')).toBe('open');
    expect(two.hasAttribute('aria-hidden')).toBe(false);
  });

  it('makes folded toasts inert and restores them when promoted', () => {
    document.body.innerHTML = '';
    const { show } = createToaster({ max: 1 });
    const first = show({ title: 'First', duration: Infinity });
    const second = show({ title: 'Second', duration: Infinity });

    expect(first.hasAttribute('inert')).toBe(true);
    vi.useFakeTimers();
    second.querySelector<HTMLElement>('[data-tlx-close]')!.click();
    vi.advanceTimersByTime(400);
    expect(first.hasAttribute('inert')).toBe(false);
    expect(first.dataset.state).toBe('open');
  });

  it('ignores child transition events while a toast is exiting', () => {
    vi.useFakeTimers();
    document.body.innerHTML = '';
    const toast = createToaster().show({ title: 'Saved', duration: Infinity });
    const close = toast.querySelector<HTMLElement>('[data-tlx-close]')!;
    close.click();
    close.dispatchEvent(new Event('transitionend', { bubbles: true }));
    expect(toast.isConnected).toBe(true);
    vi.advanceTimersByTime(400);
    expect(toast.isConnected).toBe(false);
  });

  it('keeps a focused toast available when a newer toast arrives', async () => {
    document.body.innerHTML = '';
    const { show } = createToaster({ max: 1 });
    const first = show({ title: 'First', duration: Infinity });
    first.querySelector<HTMLElement>('[data-tlx-close]')!.focus();
    show({ title: 'Second', duration: Infinity });
    expect(first.dataset.state).toBe('open');
    expect(first.hasAttribute('inert')).toBe(false);
    (document.activeElement as HTMLElement).blur();
    await Promise.resolve();
    expect(first.dataset.state).toBe('folded');
    expect(first.hasAttribute('inert')).toBe(true);
  });

  it('renders an action button that fires and dismisses', () => {
    document.body.innerHTML = '';
    const { show, region } = createToaster();
    let fired = false;

    const toast = show({
      title: 'Upload complete',
      action: { label: 'Undo', onClick: () => (fired = true) },
      duration: Infinity,
    });
    toast.querySelector<HTMLElement>('[data-tlx-toast-action]')!.click();

    expect(fired).toBe(true);
    expect(toast.getAttribute('data-state')).toBe('closed');
    expect(region.contains(toast)).toBe(true); // removal waits one paint
  });
  it('stays paused while focus remains after the pointer leaves', () => {
    vi.useFakeTimers();
    document.body.innerHTML = '';
    const toast = createToaster().show({ title: 'Saved', duration: 1000 });
    toast.dispatchEvent(new Event('pointerenter'));
    toast.dispatchEvent(new Event('focusin', { bubbles: true }));
    toast.dispatchEvent(new Event('pointerleave'));
    vi.advanceTimersByTime(1500);
    expect(toast.dataset.state).toBe('open');
  });

});
