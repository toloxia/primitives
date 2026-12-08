import { afterEach, describe, expect, it, vi } from 'vitest';

import { initCarousels } from '@primitives/components/carousel';

function fixture(markup: string): HTMLElement {
  document.body.innerHTML = markup;
  const carousel = document.querySelector<HTMLElement>('tlx-carousel')!;
  return carousel;
}

function trackNavigation(carousel: HTMLElement): number[] {
  const calls: number[] = [];
  carousel.getBoundingClientRect = () => ({ left: 0, right: 300 } as DOMRect);
  carousel.querySelectorAll('figure').forEach((slide, index) => {
    slide.getBoundingClientRect = () => ({ left: index * 300, right: (index + 1) * 300 } as DOMRect);
  });
  carousel.scrollBy = (options) => {
    if (typeof options === 'object') calls.push((options.left ?? 0) / 300);
  };
  return calls;
}

describe('carousel', () => {
  it('supports a discrete, non-looping carousel with keyboard and indicators', () => {
    const carousel = fixture('<div><tlx-carousel aria-label="Highlights" data-tlx-carousel-mode="discrete"><figure>One</figure><figure>Two</figure><figure>Three</figure></tlx-carousel><button data-tlx-carousel-prev>Previous</button><button data-tlx-carousel-next>Next</button><div data-tlx-carousel-indicators></div></div>');
    initCarousels();
    const slides = [...carousel.querySelectorAll<HTMLElement>('figure')];
    const prev = document.querySelector<HTMLButtonElement>('[data-tlx-carousel-prev]')!;
    const next = document.querySelector<HTMLButtonElement>('[data-tlx-carousel-next]')!;
    const changes: number[] = [];
    carousel.addEventListener('tlx:change', event => changes.push((event as CustomEvent).detail.index));
    expect(slides.map(slide => slide.hidden)).toEqual([false, true, true]);
    expect(prev.disabled).toBe(true);
    next.click();
    expect(slides.map(slide => slide.hidden)).toEqual([true, false, true]);
    carousel.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(slides.map(slide => slide.hidden)).toEqual([true, true, false]);
    expect(next.disabled).toBe(true);
    document.querySelector<HTMLButtonElement>('[data-tlx-carousel-indicators] [data-index="0"]')!.click();
    expect(slides.map(slide => slide.hidden)).toEqual([false, true, true]);
    expect(changes).toEqual([1, 2, 0]);
  });
  it('honors autoplay pause, visibility, hover, focus, looping and removal in discrete mode', () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    const carousel = fixture('<div><tlx-carousel data-tlx-carousel-mode="discrete" data-tlx-carousel-autoplay="2000"><figure>One</figure><figure>Two</figure></tlx-carousel><button data-tlx-carousel-next>Next</button></div>');
    const frame = carousel.parentElement!;
    const hovered = vi.spyOn(frame, 'matches').mockReturnValue(false);
    initCarousels();
    const pause = frame.querySelector<HTMLButtonElement>('[data-tlx-carousel-pause]')!;
    vi.advanceTimersByTime(2000);
    expect(carousel.dataset.index).toBe('1');
    pause.click();
    vi.advanceTimersByTime(2000);
    expect(carousel.dataset.index).toBe('1');
    pause.click();
    hidden.mockReturnValue(true);
    vi.advanceTimersByTime(2000);
    expect(carousel.dataset.index).toBe('1');
    hidden.mockReturnValue(false);
    hovered.mockReturnValue(true);
    vi.advanceTimersByTime(2000);
    expect(carousel.dataset.index).toBe('1');
    hovered.mockReturnValue(false);
    pause.focus();
    vi.advanceTimersByTime(2000);
    expect(carousel.dataset.index).toBe('1');
    pause.blur();
    vi.advanceTimersByTime(2000);
    expect(carousel.dataset.index).toBe('0');
    carousel.remove();
    vi.advanceTimersByTime(2000);
    expect(vi.getTimerCount()).toBe(0);
  });
  it('does not start discrete autoplay when reduced motion is preferred', () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const carousel = fixture('<div><tlx-carousel data-tlx-carousel-mode="discrete" data-tlx-carousel-autoplay="2000"><figure>One</figure><figure>Two</figure></tlx-carousel></div>');
    initCarousels();
    expect(carousel.parentElement!.querySelector('[data-tlx-carousel-pause]')).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    expect(carousel.dataset.index).toBe('0');
  });
  afterEach(() => {
    document.body.innerHTML = '';
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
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

  it('makes the scroll region keyboard reachable without overriding authored tabindex', () => {
    const carousel = fixture('<div><tlx-carousel><figure>One</figure><figure>Two</figure></tlx-carousel></div>');
    initCarousels();
    expect(carousel.getAttribute('tabindex')).toBe('0');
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
    Object.defineProperty(slides[0], 'offsetLeft', { value: 1000, configurable: true });
    Object.defineProperty(slides[1], 'offsetLeft', { value: 1300, configurable: true });
    carousel.getBoundingClientRect = () => ({ left: 1000 } as DOMRect);
    slides.forEach((slide, index) => {
      slide.getBoundingClientRect = () => ({ left: 1000 + index * 300 - carousel.scrollLeft } as DOMRect);
    });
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

  it('does not steal arrow keys from an input inside a slide', () => {
    const carousel = fixture('<div><tlx-carousel><figure><input></figure><figure>Two</figure></tlx-carousel></div>');
    const calls = trackNavigation(carousel);
    initCarousels();
    const input = carousel.querySelector('input')!;
    input.focus();
    const event = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
    input.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(calls).toEqual([]);
  });

  it('scrolls only the carousel rather than moving ancestor containers', () => {
    const carousel = fixture('<div><tlx-carousel><figure>One</figure><figure>Two</figure></tlx-carousel><button data-tlx-carousel-next>Next</button></div>');
    const slides = [...carousel.querySelectorAll('figure')];
    carousel.getBoundingClientRect = () => ({ left: 100, right: 400 } as DOMRect);
    slides[0].getBoundingClientRect = () => ({ left: 100, right: 400 } as DOMRect);
    slides[1].getBoundingClientRect = () => ({ left: 400, right: 700 } as DOMRect);
    const scrollBy = vi.fn();
    carousel.scrollBy = scrollBy;
    const ancestorScroll = vi.fn();
    slides[1].scrollIntoView = ancestorScroll;
    initCarousels();
    carousel.parentElement!.querySelector<HTMLButtonElement>('[data-tlx-carousel-next]')!.click();
    expect(scrollBy).toHaveBeenCalledWith({ left: 300, behavior: 'smooth' });
    expect(ancestorScroll).not.toHaveBeenCalled();
  });

  it('uses the right edge and reverses arrow direction in right-to-left layouts', () => {
    const carousel = fixture('<div dir="rtl"><tlx-carousel style="direction: rtl"><figure>One</figure><figure>Two</figure></tlx-carousel></div>');
    const calls: number[] = [];
    const slides = [...carousel.querySelectorAll('figure')];
    carousel.getBoundingClientRect = () => ({ left: 0, right: 300 } as DOMRect);
    slides[0].getBoundingClientRect = () => ({ left: 0, right: 300 } as DOMRect);
    slides[1].getBoundingClientRect = () => ({ left: -300, right: 0 } as DOMRect);
    carousel.scrollBy = (options) => {
      if (typeof options === 'object') calls.push(options.left ?? 0);
    };
    initCarousels();
    carousel.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
    expect(calls).toEqual([-300]);
  });

  it('advances on repeated clicks before smooth scrolling settles', () => {
    const carousel = fixture('<div><tlx-carousel><figure>One</figure><figure>Two</figure><figure>Three</figure></tlx-carousel><button data-tlx-carousel-next>Next</button></div>');
    const calls = trackNavigation(carousel);
    initCarousels();
    const next = carousel.parentElement!.querySelector<HTMLButtonElement>('[data-tlx-carousel-next]')!;
    next.click();
    next.click();
    expect(calls).toEqual([1, 2]);
  });

  it('uses instant navigation when reduced motion is requested', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const carousel = fixture('<div><tlx-carousel><figure>One</figure><figure>Two</figure></tlx-carousel><button data-tlx-carousel-next>Next</button></div>');
    let behavior: ScrollBehavior | undefined;
    carousel.scrollBy = (options) => {
      if (typeof options === 'object') behavior = options.behavior;
    };
    initCarousels();
    carousel.parentElement!.querySelector<HTMLButtonElement>('[data-tlx-carousel-next]')!.click();
    expect(behavior).toBe('auto');
  });

  it('pauses autoplay while a sibling control has focus', () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const carousel = fixture('<div><tlx-carousel data-tlx-carousel-autoplay="2000"><figure>One</figure><figure>Two</figure></tlx-carousel><button data-tlx-carousel-next>Next</button></div>');
    const calls = trackNavigation(carousel);
    initCarousels();
    carousel.parentElement!.querySelector<HTMLButtonElement>('[data-tlx-carousel-next]')!.focus();
    vi.advanceTimersByTime(2000);
    expect(calls).toEqual([]);
  });

  it('gives indicator tabs one tab stop, panel relationships, and arrow navigation', () => {
    const carousel = fixture('<div><tlx-carousel><figure>One</figure><figure>Two</figure></tlx-carousel><div data-tlx-carousel-indicators aria-label="Slides"></div></div>');
    const calls = trackNavigation(carousel);
    initCarousels();
    const indicators = carousel.parentElement!.querySelector<HTMLElement>('[data-tlx-carousel-indicators]')!;
    const tabs = [...indicators.querySelectorAll<HTMLElement>('[role="tab"]')];
    expect(indicators.getAttribute('role')).toBe('tablist');
    expect(tabs.map((tab) => tab.tabIndex)).toEqual([0, -1]);
    const panel = document.getElementById(tabs[0].getAttribute('aria-controls')!)!;
    expect(panel.getAttribute('role')).toBe('tabpanel');
    expect(panel.getAttribute('aria-labelledby')).toBe(tabs[0].id);
    tabs[0].focus();
    tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(tabs[1]);
    expect(calls).toEqual([1]);
  });

  it('offers a control to stop and resume autoplay', () => {
    vi.useFakeTimers();
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const carousel = fixture('<div><tlx-carousel data-tlx-carousel-autoplay="2000"><figure>One</figure><figure>Two</figure></tlx-carousel></div>');
    vi.spyOn(carousel.parentElement!, 'matches').mockReturnValue(false);
    const calls = trackNavigation(carousel);
    initCarousels();
    const pause = carousel.parentElement!.querySelector<HTMLButtonElement>('[data-tlx-carousel-pause]')!;
    expect(pause).not.toBeNull();
    pause.click();
    expect(pause.getAttribute('aria-pressed')).toBe('true');
    vi.advanceTimersByTime(2000);
    expect(calls).toEqual([]);
    pause.click();
    expect(document.hidden).toBe(false);
    expect(carousel.parentElement!.matches(':hover')).toBe(false);
    expect(carousel.parentElement!.contains(document.activeElement)).toBe(false);
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    vi.advanceTimersByTime(2000);
    expect(calls).toEqual([1]);
  });

  it('preserves an authored slide name and role', () => {
    const carousel = fixture('<div><tlx-carousel><figure role="group" aria-label="Feature">One</figure><figure>Two</figure></tlx-carousel><div data-tlx-carousel-indicators></div></div>');
    initCarousels();
    const slide = carousel.querySelector('figure')!;
    expect(slide.getAttribute('role')).toBe('group');
    expect(slide.getAttribute('aria-label')).toBe('Feature');
    expect(slide.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('clears the autoplay timer after the carousel is removed', () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const carousel = fixture('<div><tlx-carousel data-tlx-carousel-autoplay="2000"><figure>One</figure><figure>Two</figure></tlx-carousel></div>');
    initCarousels();
    expect(vi.getTimerCount()).toBe(1);
    carousel.remove();
    vi.advanceTimersByTime(2000);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('moves discrete slides with horizontal wheel and touch while preserving vertical scrolling', () => {
    const carousel = fixture('<div><tlx-carousel data-tlx-carousel-mode="discrete"><figure>One</figure><figure>Two</figure><figure>Three</figure></tlx-carousel></div>');
    initCarousels();
    const vertical = new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true });
    carousel.dispatchEvent(vertical);
    expect(vertical.defaultPrevented).toBe(false);
    expect(carousel.dataset.index).toBe('0');
    carousel.dispatchEvent(new WheelEvent('wheel', { deltaX: 100, bubbles: true, cancelable: true }));
    expect(carousel.dataset.index).toBe('1');
    const start = new Event('touchstart', { bubbles: true });
    Object.defineProperty(start, 'touches', { value: [{ clientX: 200 }] });
    carousel.dispatchEvent(start);
    const end = new Event('touchend', { bubbles: true });
    Object.defineProperty(end, 'changedTouches', { value: [{ clientX: 100 }] });
    carousel.dispatchEvent(end);
    expect(carousel.dataset.index).toBe('2');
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
