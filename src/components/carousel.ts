/**
 * Carousel: a scroll-snap strip of slides with prev/next controls and
 * optional indicators. The movement is the platform's — CSS scroll snap
 * does the physics, this module only aims the scroll — so there is no
 * transform engine, no resize math, and touch swiping is the browser's.
 *
 * Markup contract:
 *
 * ```html
 * <tlx-carousel aria-label="Highlights">
 *   <figure>…</figure>
 *   <figure>…</figure>
 * </tlx-carousel>
 * ```
 *
 * Direct element children are the slides. The binding marks each one
 * `aria-roledescription="slide"` with an "n of m" label, and adds the
 * ARIA carousel container contract (`role="region"`,
 * `aria-roledescription="carousel"`) when the author left them off.
 *
 * Controls are authored when possible — `<button data-tlx-carousel-prev>`,
 * `data-tlx-carousel-next`, and an optional `data-tlx-carousel-indicators`
 * container the module fills with one dot button per slide — and created
 * when absent, so the preview works with no script from the author.
 * Arrow keys move when focus is inside the carousel. The host mirrors the
 * current position as `data-index` and slides carry `data-state="active"`
 * / `"idle"`; every move dispatches bubbling `tlx:change`.
 *
 * Autoplay (`data-tlx-carousel-autoplay`, milliseconds as the value)
 * advances on a timer and pauses while hovered, focused, or hidden — and
 * never starts for `prefers-reduced-motion` users.
 */

import { clampNumber } from './shared.ts';

function slidesOf(carousel: HTMLElement): HTMLElement[] {
  return Array.from(carousel.children).filter(
    (child): child is HTMLElement =>
      child instanceof HTMLElement &&
      child.getAttribute('aria-roledescription') === 'slide' &&
      child.getAttribute('aria-hidden') !== 'true',
  );
}

/** The slide whose start edge sits nearest the carousel's start edge. */
function currentIndexOf(carousel: HTMLElement, slides: HTMLElement[]): number {
  const origin = carousel.scrollLeft;
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  slides.forEach((slide, index) => {
    const distance = Math.abs(slide.offsetLeft - origin);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  });
  return best;
}

function goTo(carousel: HTMLElement, slides: HTMLElement[], index: number): void {
  const target = slides[clampNumber(index, 0, slides.length - 1)];
  if (target === undefined) return;
  // Real engines all have scrollIntoView; the guard keeps layout-less test
  // DOMs from throwing on the call.
  if (typeof target.scrollIntoView === 'function') {
    target.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
  }
}

function markCurrent(carousel: HTMLElement, slides: HTMLElement[], index: number): void {
  carousel.setAttribute('data-index', String(index));
  slides.forEach((slide, i) => {
    slide.setAttribute('data-state', i === index ? 'active' : 'idle');
  });
  for (const dot of (carousel.parentElement ?? carousel).querySelectorAll(
    '[data-tlx-carousel-indicators] [role="tab"]',
  )) {
    dot.setAttribute('aria-selected', dot.getAttribute('data-index') === String(index) ? 'true' : 'false');
  }
}

function bindCarousel(carousel: HTMLElement): void {
  // Container contract first, so the slide scan below sees what it expects.
  if (carousel.getAttribute('role') === null) carousel.setAttribute('role', 'region');
  if (carousel.getAttribute('aria-roledescription') === null) {
    carousel.setAttribute('aria-roledescription', 'carousel');
  }
  // Controls and the indicator row are children too, but not slides.
  const isControl = (child: Element) =>
    child.matches(
      '[data-tlx-carousel-prev], [data-tlx-carousel-next], [data-tlx-carousel-indicators]',
    );
  for (const child of Array.from(carousel.children)) {
    if (!(child instanceof HTMLElement) || isControl(child)) continue;
    if (child.getAttribute('aria-roledescription') === null) {
      child.setAttribute('aria-roledescription', 'slide');
    }
  }

  const slides = slidesOf(carousel);
  slides.forEach((slide, i) => {
    if (slide.getAttribute('aria-label') === null) {
      slide.setAttribute('aria-label', `${i + 1} of ${slides.length}`);
    }
    if (slide.id === '') slide.id = `tlx-slide-${carouselIndexCounter++}`;
  });

  const move = (delta: 1 | -1) => {
    const current = currentIndexOf(carousel, slides);
    const next = clampNumber(current + delta, 0, slides.length - 1);
    if (next === current) return;
    goTo(carousel, slides, next);
  };

  // Controls and indicators live beside the scroll strip (authored in the
  // carousel's parent frame, or created there), so they never scroll away
  // with the slides.
  const frameEl = carousel.parentElement ?? carousel;
  for (const [selector, delta, label] of [
    ['[data-tlx-carousel-prev]', -1, 'Previous slide'],
    ['[data-tlx-carousel-next]', 1, 'Next slide'],
  ] as const) {
    const control = frameEl.querySelector<HTMLElement>(selector);
    if (control === null) {
      const button = carousel.ownerDocument.createElement('button');
      button.type = 'button';
      button.setAttribute(selector.slice(1, -1), '');
      button.setAttribute('aria-label', label);
      frameEl.append(button);
      button.addEventListener('click', () => move(delta));
    } else {
      if (control.getAttribute('aria-label') === null) {
        control.setAttribute('aria-label', label);
      }
      control.addEventListener('click', () => move(delta));
    }
  }

  const indicators = frameEl.querySelector<HTMLElement>('[data-tlx-carousel-indicators]');
  if (indicators !== null && indicators.childElementCount === 0) {
    slides.forEach((slide, i) => {
      const dot = indicators.ownerDocument.createElement('button');
      dot.type = 'button';
      dot.setAttribute('role', 'tab');
      dot.setAttribute('data-index', String(i));
      dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
      dot.setAttribute('aria-controls', slide.id);
      dot.addEventListener('click', () => goTo(carousel, slides, i));
      indicators.append(dot);
    });
  } else if (indicators !== null) {
    // Already-populated indicators (a rebound subtree or reconnected clone):
    // the buttons exist, their listeners do not. Re-attach by data-index.
    for (const dot of Array.from(indicators.querySelectorAll<HTMLElement>('[data-index]'))) {
      const index = Number(dot.getAttribute('data-index'));
      dot.addEventListener('click', () => goTo(carousel, slides, index));
    }
  }

  carousel.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      move(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      move(1);
    }
  });

  // Scroll is the state machine: sync the mirrors whenever the platform
  // settles the strip on a slide (user swipe included), and announce a
  // change when the settled position differs from the announced one.
  let frame: number | undefined;
  let announced = currentIndexOf(carousel, slides);
  const sync = () => {
    if (frame !== undefined) return;
    frame = carousel.ownerDocument.defaultView?.requestAnimationFrame(() => {
      frame = undefined;
      const index = currentIndexOf(carousel, slides);
      markCurrent(carousel, slidesOf(carousel), index);
      if (index !== announced) {
        announced = index;
        carousel.dispatchEvent(
          new CustomEvent('tlx:change', { bubbles: true, detail: { index } }),
        );
      }
    });
  };
  carousel.addEventListener('scroll', sync, { passive: true });
  markCurrent(carousel, slides, announced);

  const autoplay = carousel.getAttribute('data-tlx-carousel-autoplay');
  const motionOK =
    typeof matchMedia !== 'function' ||
    !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (autoplay !== null && motionOK && slides.length > 1) {
    const interval = Math.max(2000, Number(autoplay) || 5000);
    const timer = carousel.ownerDocument.defaultView?.setInterval(() => {
      const hidden = carousel.ownerDocument.hidden;
      const hovered = carousel.matches(':hover');
      const focused = carousel.contains(carousel.ownerDocument.activeElement);
      if (hidden || hovered || focused) return;
      const current = currentIndexOf(carousel, slides);
      goTo(carousel, slides, current + 1 >= slides.length ? 0 : current + 1);
    }, interval);
    if (timer !== undefined) {
      // ponytail: teardown by stored interval id; nothing else needs it today.
      carousel.dataset.tlxCarouselStop = String(timer);
    }
  }
}

let carouselIndexCounter = 0;

function initCarousels(root: ParentNode = document): void {
  for (const carousel of root.querySelectorAll<HTMLElement>('tlx-carousel, [data-tlx-carousel]')) {
    if (carousel.dataset.tlxCarouselBound === 'true') continue;
    carousel.dataset.tlxCarouselBound = 'true';
    bindCarousel(carousel);
  }
}

export { initCarousels };
