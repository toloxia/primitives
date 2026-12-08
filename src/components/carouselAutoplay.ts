/** Shared autoplay lifecycle for scroll and discrete carousel modes. */
export function bindCarouselAutoplay(carousel: HTMLElement, frame: HTMLElement, slideCount: number, advance: () => void): void {
  const autoplay = carousel.getAttribute('data-tlx-carousel-autoplay');
  const motionOK = typeof matchMedia !== 'function' || !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (autoplay === null || !motionOK || slideCount <= 1) return;
  let pause = frame.querySelector<HTMLElement>('[data-tlx-carousel-pause]');
  if (pause === null) {
    const button = carousel.ownerDocument.createElement('button');
    button.type = 'button';
    button.setAttribute('data-tlx-carousel-pause', '');
    button.textContent = 'Pause automatic rotation';
    frame.append(button);
    pause = button;
  }
  let paused = pause.getAttribute('aria-pressed') === 'true';
  pause.setAttribute('aria-pressed', paused ? 'true' : 'false');
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.setAttribute('aria-pressed', paused ? 'true' : 'false');
  });
  const interval = Math.max(2000, Number(autoplay) || 5000);
  const timer = carousel.ownerDocument.defaultView?.setInterval(() => {
    if (!carousel.isConnected) {
      if (timer !== undefined) carousel.ownerDocument.defaultView?.clearInterval(timer);
      return;
    }
    if (paused || carousel.ownerDocument.hidden || frame.matches(':hover') || frame.contains(carousel.ownerDocument.activeElement)) return;
    advance();
  }, interval);
  if (timer !== undefined) carousel.dataset.tlxCarouselStop = String(timer);
}
