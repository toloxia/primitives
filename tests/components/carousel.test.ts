import { afterEach, describe, expect, it } from 'vitest';

import { initCarousels } from '@primitives/components/carousel';

function fixture(markup: string): HTMLElement {
  document.body.innerHTML = markup;
  const carousel = document.querySelector<HTMLElement>('tlx-carousel')!;
  return carousel;
}

describe('carousel', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('marks the container and slide contract, and creates missing controls', () => {
    const carousel = fixture(`
      <tlx-carousel aria-label="Highlights">
        <figure>First</figure>
        <figure>Second</figure>
        <figure>Third</figure>
      </tlx-carousel>
    `);
    initCarousels();

    expect(carousel.getAttribute('role')).toBe('region');
    expect(carousel.getAttribute('aria-roledescription')).toBe('carousel');
    const slides = [...carousel.children].filter(
      (child) => child.getAttribute('aria-roledescription') === 'slide',
    );
    expect(slides).toHaveLength(3);
    expect(slides[0].getAttribute('aria-label')).toBe('1 of 3');
    expect(slides[2].getAttribute('aria-label')).toBe('3 of 3');
    expect(slides.every((slide) => slide.id !== '')).toBe(true);

    // Created controls land beside the strip, in the parent frame.
    const prev = document.querySelector<HTMLElement>('[data-tlx-carousel-prev]')!;
    const next = document.querySelector<HTMLElement>('[data-tlx-carousel-next]')!;
    expect(prev.type).toBe('button');
    expect(prev.getAttribute('aria-label')).toBe('Previous slide');
    expect(next.getAttribute('aria-label')).toBe('Next slide');
    expect(carousel.getAttribute('data-index')).toBe('0');
    expect(slides[0].getAttribute('data-state')).toBe('active');
    expect(slides[1].getAttribute('data-state')).toBe('idle');
  });

  it('uses authored controls and fills an authored indicator row', () => {
    const carousel = fixture(`
      <tlx-carousel aria-label="Highlights">
        <button type="button" data-tlx-carousel-prev aria-label="Back"></button>
        <button type="button" data-tlx-carousel-next></button>
        <div data-tlx-carousel-indicators role="tablist" aria-label="Slides"></div>
        <figure>One</figure>
        <figure>Two</figure>
      </tlx-carousel>
    `);
    initCarousels();

    // Authored labels are never overwritten.
    expect(carousel.querySelector('[data-tlx-carousel-prev]')!.getAttribute('aria-label')).toBe('Back');
    expect(carousel.querySelector('[data-tlx-carousel-next]')!.getAttribute('aria-label')).toBe('Next slide');
    const dots = [...carousel.querySelectorAll('[data-tlx-carousel-indicators] [role="tab"]')];
    expect(dots).toHaveLength(2);
    expect(dots[0].getAttribute('aria-label')).toBe('Go to slide 1');
    expect(dots[1].getAttribute('aria-controls')).toBe(
      carousel.querySelectorAll('figure')[1].id,
    );
  });

  it('announces tlx:change when scrolling settles on another slide', async () => {
    const carousel = fixture(`
      <tlx-carousel aria-label="Highlights">
        <figure>One</figure>
        <figure>Two</figure>
      </tlx-carousel>
    `);
    const slides = [...carousel.querySelectorAll('figure')];
    // Layout-less DOM: hand the geometry the scroll sync reads.
    Object.defineProperty(slides[0], 'offsetLeft', { value: 0, configurable: true });
    Object.defineProperty(slides[1], 'offsetLeft', { value: 300, configurable: true });
    const view = carousel.ownerDocument.defaultView!;
    // Async like a real frame: the callback runs after the id is assigned.
    view.requestAnimationFrame = ((cb: (time: number) => void) => {
      queueMicrotask(() => cb(0));
      return 1;
    }) as typeof view.requestAnimationFrame;
    initCarousels();

    let seen: number | undefined;
    carousel.addEventListener('tlx:change', (event) => {
      seen = (event as CustomEvent).detail.index;
    });

    Object.defineProperty(carousel, 'scrollLeft', { value: 310, configurable: true, writable: true });
    carousel.dispatchEvent(new Event('scroll'));
    await Promise.resolve();

    expect(seen).toBe(1);
    expect(carousel.getAttribute('data-index')).toBe('1');
    expect(slides[1].getAttribute('data-state')).toBe('active');
    expect(slides[0].getAttribute('data-state')).toBe('idle');

    // Scrolling back re-announces; scrolling within the same slide does not.
    Object.defineProperty(carousel, 'scrollLeft', { value: 20, configurable: true, writable: true });
    carousel.dispatchEvent(new Event('scroll'));
    await Promise.resolve();
    expect(seen).toBe(0);
    Object.defineProperty(carousel, 'scrollLeft', { value: 25, configurable: true, writable: true });
    carousel.dispatchEvent(new Event('scroll'));
    await Promise.resolve();
    expect(seen).toBe(0);
  });

  it('re-binds are idempotent', () => {
    const carousel = fixture(`
      <tlx-carousel aria-label="H">
        <figure>A</figure>
      </tlx-carousel>
    `);
    initCarousels();
    const afterFirst = carousel.children.length;
    initCarousels();
    expect(carousel.children.length).toBe(afterFirst);
  });
});
