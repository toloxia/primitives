import { describe, expect, it } from 'vitest';

import { createToaster } from '@primitives/components/toast';
import { initToasters } from '@primitives/components/toast';

describe('toast', () => {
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
});
