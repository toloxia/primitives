import { queryIncludingRoot } from '../internal/query.ts';
import { bindDiscreteCarousel } from './carouselDiscrete.ts';
import { bindCarouselAutoplay } from './carouselAutoplay.ts';

/**
 * Carousel: a scroll-snap strip of slides with prev/next controls and
 * optional indicators. The movement is the platform's — CSS scroll snap
 * does the physics, this module only aims the scroll — so there is no
 * transform engine, no resize math, and touch swiping is the browser's.
 *
 * Markup contract:
 *
 * ```html
 * <div class="carousel-frame">
 *   <tlx-carousel aria-label="Highlights">
 *     <tlx-carousel-slide>First slide</tlx-carousel-slide>
 *     <tlx-carousel-slide>Second slide</tlx-carousel-slide>
 *   </tlx-carousel>
 *   <tlx-carousel-prev aria-label="Previous slide">Previous</tlx-carousel-prev>
 *   <tlx-carousel-next aria-label="Next slide">Next</tlx-carousel-next>
 *   <tlx-carousel-indicators></tlx-carousel-indicators>
 * </div>
 * ```
 *
 * Direct element children are the slides. The binding marks each one
 * `aria-roledescription="slide"` with an "n of m" label, and adds the
 * ARIA carousel container contract (`role="region"`,
 * `aria-roledescription="carousel"`) when the author left them off.
 *
 * Controls are authored when possible — `<tlx-carousel-prev>`,
 * `<tlx-carousel-next>`, and an optional `<tlx-carousel-indicators>`
 * container the module fills with one dot button per slide — and created
 * when absent, so the preview works with no script from the author.
 * Arrow keys move when focus is inside the carousel. The host mirrors the
 * current position as `data-index` and slides carry `data-state="active"`
 * / `"idle"`; every move dispatches bubbling `tlx:change`.
 * Set `data-tlx-carousel-mode="discrete"` to show one slide at a time with
 * non-looping controls and independent indicator buttons.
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
  const rtl = getComputedStyle(carousel).direction === 'rtl';
  const bounds = carousel.getBoundingClientRect();
  const origin = rtl ? bounds.right : bounds.left;
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  slides.forEach((slide, index) => {
    const bounds = slide.getBoundingClientRect();
    const distance = Math.abs((rtl ? bounds.right : bounds.left) - origin);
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
  // Scroll the strip itself: scrollIntoView also moves ancestor scroll
  // containers and can unexpectedly pull the whole page toward the slide.
  if (typeof carousel.scrollBy === 'function') {
    const reducedMotion = typeof matchMedia === 'function' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rtl = getComputedStyle(carousel).direction === 'rtl';
    const strip = carousel.getBoundingClientRect();
    const slide = target.getBoundingClientRect();
    const left = rtl ? slide.right - strip.right : slide.left - strip.left;
    carousel.scrollBy({ left, behavior: reducedMotion ? 'auto' : 'smooth' });
  }
}

function markCurrent(carousel: HTMLElement, slides: HTMLElement[], index: number): void {
  carousel.setAttribute('data-index', String(index));
  slides.forEach((slide, i) => {
    slide.setAttribute('data-state', i === index ? 'active' : 'idle');
  });
  for (const dot of (carousel.parentElement ?? carousel).querySelectorAll(
    '[data-tlx-carousel-indicators] [role="tab"], tlx-carousel-indicators [role="tab"]',
  )) {
    const selected = dot.getAttribute('data-index') === String(index);
    dot.setAttribute('aria-selected', selected ? 'true' : 'false');
    dot.setAttribute('tabindex', selected ? '0' : '-1');
  }
}

function bindCarousel(carousel: HTMLElement): void {
  // Container contract first, so the slide scan below sees what it expects.
  if (carousel.getAttribute('role') === null) carousel.setAttribute('role', 'region');
  if (!carousel.hasAttribute('tabindex')) carousel.setAttribute('tabindex', '0');
  if (carousel.getAttribute('aria-roledescription') === null) {
    carousel.setAttribute('aria-roledescription', 'carousel');
  }
  // Controls and the indicator row are children too, but not slides.
  const isControl = (child: Element) =>
    child.matches(
      '[data-tlx-carousel-prev], [data-tlx-carousel-next], [data-tlx-carousel-pause], [data-tlx-carousel-indicators], tlx-carousel-prev, tlx-carousel-next, tlx-carousel-pause, tlx-carousel-indicators',
    );
  for (const child of Array.from(carousel.children)) {
    if (!(child instanceof HTMLElement) || isControl(child)) continue;
    if (child.getAttribute('aria-roledescription') === null) {
      child.setAttribute('aria-roledescription', 'slide');
    }
  }

  const slides = slidesOf(carousel);
  const authoredSlideNames = new Set(slides.filter((slide) => slide.hasAttribute('aria-label') || slide.hasAttribute('aria-labelledby')));
  slides.forEach((slide, i) => {
    if (slide.getAttribute('aria-label') === null) {
      slide.setAttribute('aria-label', `${i + 1} of ${slides.length}`);
    }
    if (slide.id === '') slide.id = `tlx-slide-${carouselIndexCounter++}`;
  });

  // Opt into a single visible slide and non-looping controls. Existing
  // scroll-snap carousels retain their default behavior.
  if (carousel.dataset.tlxCarouselMode === 'discrete') {
    bindDiscreteCarousel(carousel, slides);
    return;
  }

  // Retain the requested destination while smooth scrolling is in flight.
  let requestedIndex: number | undefined;
  const navigate = (index: number) => {
    requestedIndex = clampNumber(index, 0, slides.length - 1);
    goTo(carousel, slides, requestedIndex);
  };
  const move = (delta: 1 | -1) => {
    const current = requestedIndex ?? currentIndexOf(carousel, slides);
    const next = clampNumber(current + delta, 0, slides.length - 1);
    if (next !== current) navigate(next);
  };
  const releaseRequestedIndex = () => { requestedIndex = undefined; };
  carousel.addEventListener('pointerdown', releaseRequestedIndex);
  carousel.addEventListener('wheel', releaseRequestedIndex, { passive: true });
  carousel.addEventListener('scrollend', releaseRequestedIndex);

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

  const indicators = frameEl.querySelector<HTMLElement>('tlx-carousel-indicators, [data-tlx-carousel-indicators]');
  if (indicators !== null && indicators.childElementCount === 0) {
    slides.forEach((slide, i) => {
      const dot = indicators.ownerDocument.createElement('button');
      dot.type = 'button';
      dot.setAttribute('role', 'tab');
      dot.setAttribute('data-index', String(i));
      dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
      dot.setAttribute('aria-controls', slide.id);
      dot.addEventListener('click', () => navigate(i));
      indicators.append(dot);
    });
  } else if (indicators !== null) {
    // Already-populated indicators (a rebound subtree or reconnected clone):
    // the buttons exist, their listeners do not. Re-attach by data-index.
    for (const dot of Array.from(indicators.querySelectorAll<HTMLElement>('[data-index]'))) {
      const index = Number(dot.getAttribute('data-index'));
      dot.addEventListener('click', () => { if (Number.isInteger(index)) navigate(index); });
    }
  }

  if (indicators !== null) {
    if (!indicators.hasAttribute('role')) indicators.setAttribute('role', 'tablist');
    const tabs = Array.from(indicators.querySelectorAll<HTMLElement>('[role="tab"][data-index]'));
    for (const tab of tabs) {
      const index = Number(tab.dataset.index);
      const slide = slides[index];
      if (slide === undefined) continue;
      if (tab.id === '') tab.id = `tlx-carousel-tab-${carouselIndexCounter++}`;
      if (!tab.hasAttribute('aria-controls')) tab.setAttribute('aria-controls', slide.id);
      if (!slide.hasAttribute('role')) slide.setAttribute('role', 'tabpanel');
      if (slide.getAttribute('role') === 'tabpanel' && !authoredSlideNames.has(slide) && !slide.hasAttribute('aria-labelledby')) {
        slide.setAttribute('aria-labelledby', tab.id);
      }
    }
    indicators.addEventListener('keydown', (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const enabled = tabs.filter((tab) => tab.getAttribute('aria-disabled') !== 'true' && !tab.matches(':disabled'));
      const current = enabled.indexOf(indicators.ownerDocument.activeElement as HTMLElement);
      if (current < 0 || enabled.length === 0) return;
      const rtl = getComputedStyle(indicators).direction === 'rtl';
      let index: number;
      if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) index = (current + 1) % enabled.length;
      else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) index = (current - 1 + enabled.length) % enabled.length;
      else if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = enabled.length - 1;
      else return;
      const next = enabled[index];
      if (next === undefined) return;
      event.preventDefault();
      for (const tab of tabs) tab.tabIndex = tab === next ? 0 : -1;
      next.focus();
      const destination = Number(next.dataset.index);
      if (Number.isInteger(destination)) navigate(destination);
    });
  }

  carousel.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (target instanceof Element && target.closest(
      'input, textarea, select, button, a[href], [contenteditable]:not([contenteditable="false"]), [role="slider"], [role="textbox"], [role="listbox"], [role="tablist"], [role="tree"], [role="menu"]',
    ) !== null) return;
    const rtl = getComputedStyle(carousel).direction === 'rtl';
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move((event.key === 'ArrowRight') !== rtl ? 1 : -1);
    }
  });


  // Scroll is the state machine: sync on swipe or navigation.
  let frame: number | undefined;
  let announced = currentIndexOf(carousel, slides);
  const sync = () => {
    if (frame !== undefined) return;
    frame = carousel.ownerDocument.defaultView?.requestAnimationFrame(() => {
      frame = undefined;
      const index = currentIndexOf(carousel, slides);
      if (index === requestedIndex) requestedIndex = undefined;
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

  bindCarouselAutoplay(carousel, frameEl, slides.length, () => {
    const current = currentIndexOf(carousel, slides);
    navigate(current + 1 >= slides.length ? 0 : current + 1);
  });
}

let carouselIndexCounter = 0;

function initCarousels(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  for (const carousel of queryIncludingRoot<HTMLElement>(root, 'tlx-carousel, [data-tlx-carousel]')) {
    if (carousel.dataset.tlxCarouselBound === 'true') continue;
    carousel.dataset.tlxCarouselBound = 'true';
    bindCarousel(carousel);
  }
}

export { initCarousels };
