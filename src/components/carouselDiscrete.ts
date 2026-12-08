import { bindCarouselAutoplay } from './carouselAutoplay.ts';

/** Discrete carousel mode: one visible slide and non-looping controls. */
export function bindDiscreteCarousel(carousel: HTMLElement, slides: HTMLElement[]): void {
  const frame = carousel.parentElement ?? carousel;
  const control = (name: 'prev' | 'next', label: string): HTMLElement => {
    const selector = `[data-tlx-carousel-${name}]`;
    let element = frame.querySelector<HTMLElement>(selector);
    if (element === null) {
      element = carousel.ownerDocument.createElement('button');
      (element as HTMLButtonElement).type = 'button';
      element.setAttribute(`data-tlx-carousel-${name}`, '');
      element.textContent = label;
      frame.append(element);
    }
    if (!element.hasAttribute('aria-label')) element.setAttribute('aria-label', label);
    return element;
  };
  const prev = control('prev', 'Previous slide');
  const next = control('next', 'Next slide');
  const indicators = frame.querySelector<HTMLElement>('tlx-carousel-indicators, [data-tlx-carousel-indicators]');
  if (indicators !== null) {
    indicators.setAttribute('role', 'group');
    if (indicators.childElementCount === 0) slides.forEach((_, i) => {
      const button = carousel.ownerDocument.createElement('button');
      button.type = 'button';
      button.dataset.index = String(i);
      button.setAttribute('aria-label', `Go to slide ${i + 1}`);
      indicators.append(button);
    });
  }
  const dots = Array.from(indicators?.querySelectorAll<HTMLButtonElement>('button[data-index]') ?? []);
  let current = 0;
  const setIndex = (index: number, notify = true) => {
    const previous = current;
    current = Math.max(0, Math.min(slides.length - 1, index));
    carousel.dataset.index = String(current);
    slides.forEach((slide, i) => {
      if (i !== current && slide.contains(carousel.ownerDocument.activeElement)) carousel.focus();
      slide.hidden = i !== current;
      slide.setAttribute('data-state', i === current ? 'active' : 'idle');
      slide.setAttribute('role', 'group');
    });
    for (const [element, disabled] of [[prev, current === 0], [next, current >= slides.length - 1]] as const) {
      const button = element instanceof HTMLButtonElement ? element : element.querySelector('button');
      if (button !== null) button.disabled = disabled;
    }
    dots.forEach((dot, i) => {
      dot.removeAttribute('role');
      dot.removeAttribute('aria-selected');
      dot.removeAttribute('tabindex');
      if (i === current) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
    if (notify && previous !== current) carousel.dispatchEvent(new CustomEvent('tlx:change', { bubbles: true, detail: { index: current } }));
  };
  prev.addEventListener('click', () => setIndex(current - 1));
  next.addEventListener('click', () => setIndex(current + 1));
  dots.forEach(dot => dot.addEventListener('click', () => setIndex(Number(dot.dataset.index))));
  let touchStart: number | undefined;
  carousel.addEventListener('touchstart', event => { touchStart = event.touches[0]?.clientX; }, { passive: true });
  carousel.addEventListener('touchend', event => {
    const end = event.changedTouches[0]?.clientX;
    if (touchStart !== undefined && end !== undefined && Math.abs(end - touchStart) > 40) {
      const forward = (end < touchStart) !== (getComputedStyle(carousel).direction === 'rtl');
      setIndex(current + (forward ? 1 : -1));
    }
    touchStart = undefined;
  }, { passive: true });
  let lastWheel = 0;
  carousel.addEventListener('wheel', event => {
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || Math.abs(event.deltaX) < 10) return;
    const forward = (event.deltaX > 0) !== (getComputedStyle(carousel).direction === 'rtl');
    if ((forward && current >= slides.length - 1) || (!forward && current === 0)) return;
    event.preventDefault();
    if (Date.now() - lastWheel < 350) return;
    lastWheel = Date.now();
    setIndex(current + (forward ? 1 : -1));
  }, { passive: false });
  carousel.addEventListener('keydown', event => {
    if (event.target !== carousel || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const forward = (event.key === 'ArrowRight') !== (getComputedStyle(carousel).direction === 'rtl');
    setIndex(current + (forward ? 1 : -1));
  });
  setIndex(0, false);
  bindCarouselAutoplay(carousel, frame, slides.length, () => setIndex(current + 1 >= slides.length ? 0 : current + 1));
}
