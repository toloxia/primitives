/**
 * Focus/tabbability queries used by focus scoping and trapping.
 *
 * These utilities approximate what the browser considers a keyboard tab stop.
 * They are deliberately scoped to the checks that matter for focus traps:
 * the element itself, its disabled state, `inert` subtrees, and render
 * visibility.
 *
 * Known limitations (documented in ARCHITECTURE.md):
 * - Shadow DOM is not traversed; only flat DOM within the given container.
 * - `display: none` on an ancestor is detected via `checkVisibility()` where
 *   available, and via a manual ancestor walk otherwise.
 *
 * Tab order follows the browser rule: elements with positive `tabindex`
 * come first (ascending by value), the rest follow in DOM order.
 */

const TABBABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not(:disabled)',
  'input:not(:disabled)',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  'iframe',
  'audio[controls]',
  'video[controls]',
  'summary',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex^="-"])',
].join(', ');

const FOCUSABLE_FALLBACK_SELECTOR = [
  'a[href]',
  'area[href]',
  'button',
  'input',
  'select',
  'textarea',
  'iframe',
  'audio[controls]',
  'video[controls]',
  'summary',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]',
].join(', ');

function isInert(element: Element): boolean {
  return element.closest('[inert]') !== null;
}

function isDisabled(element: HTMLElement): boolean {
  const owner = element as HTMLButtonElement;
  if (typeof owner.disabled === 'boolean' && owner.disabled) {
    return true;
  }
  // Form controls inside a disabled fieldset are disabled by the browser.
  return element.closest('fieldset[disabled]') !== null;
}

function isHidden(element: HTMLElement, container: HTMLElement | null): boolean {
  if (typeof element.checkVisibility === 'function') {
    return !element.checkVisibility({ checkVisibilityCSS: true });
  }

  // Fallback walk (jsdom and older engines): check the element and its
  // ancestors up to (and including) the scoping container for computed
  // `display: none`; `visibility` inherits, so the element check covers
  // hidden ancestors for that property.
  const styles = getComputedStyle(element);
  if (styles.display === 'none' || styles.visibility === 'hidden' || styles.visibility === 'collapse') {
    return true;
  }
  let current = element.parentElement;
  while (current !== null && current !== container) {
    if (getComputedStyle(current).display === 'none') {
      return true;
    }
    current = current.parentElement;
  }
  return false;
}

function hasPositiveTabStop(element: HTMLElement): boolean {
  if (!element.hasAttribute('tabindex')) {
    return true;
  }
  const value = Number.parseInt(element.getAttribute('tabindex') ?? '', 10);
  return !Number.isNaN(value) && value >= 0;
}

function isRadioExcludedByCheckedSibling(element: HTMLInputElement, container: HTMLElement | null): boolean {
  if (element.type !== 'radio' || !element.name) {
    return false;
  }
  const scope: ParentNode =
    element.form ?? (container ?? element.ownerDocument) ?? element.ownerDocument;
  const radios = scope.querySelectorAll<HTMLInputElement>(
    `input[type="radio"][name="${CSS.escape(element.name)}"]`,
  );
  let anyChecked = false;
  for (const radio of radios) {
    if (radio.checked) {
      anyChecked = true;
      break;
    }
  }
  if (!anyChecked) {
    return false;
  }
  // In a radio group with a selection, only the checked radio is a tab stop.
  return !element.checked;
}

/**
 * Returns whether `element` is a keyboard tab stop within `container`
 * (defaults to the document). Mirrors browser behavior for the checks listed
 * in the module documentation; a `container` bounds the visibility walk and
 * radio-group lookup.
 */
export function isTabbable(element: HTMLElement, container: HTMLElement | null = null): boolean {
  if (element.nodeType !== 1) {
    return false;
  }
  if (!element.matches(FOCUSABLE_FALLBACK_SELECTOR)) {
    return false;
  }
  if (isInert(element) || isDisabled(element) || isHidden(element, container)) {
    return false;
  }
  if (!hasPositiveTabStop(element)) {
    return false;
  }
  if (element instanceof HTMLInputElement && isRadioExcludedByCheckedSibling(element, container)) {
    return false;
  }
  return true;
}

/**
 * Returns all tabbable elements inside `container`, in browser tab order:
 * positive-`tabindex` elements first (ascending), the rest in DOM order.
 *
 * The container itself is not considered, it typically carries
 * `tabindex="-1"` and is focused as a fallback by the focus scope when the
 * scope contains no tab stops.
 */
export function getTabbableElements(container: HTMLElement): HTMLElement[] {
  const candidates = container.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR);
  const tabbable: HTMLElement[] = [];
  for (const candidate of candidates) {
    if (isTabbable(candidate, container)) {
      tabbable.push(candidate);
    }
  }
  // `sort` is stable (ES2019+), so equal positive values and all
  // non-positive elements keep their DOM order.
  tabbable.sort((a, b) => {
    const ai = getPositiveTabindexValue(a);
    const bi = getPositiveTabindexValue(b);
    if (ai > 0 && bi > 0) {
      return ai - bi;
    }
    if (ai > 0) {
      return -1;
    }
    if (bi > 0) {
      return 1;
    }
    return 0;
  });
  return tabbable;
}

function getPositiveTabindexValue(element: HTMLElement): number {
  const value = Number.parseInt(element.getAttribute('tabindex') ?? '', 10);
  return Number.isNaN(value) || value < 1 ? 0 : value;
}

/**
 * Returns the first tabbable element inside `container`, or `null`.
 */
export function getFirstTabbable(container: HTMLElement): HTMLElement | null {
  return getTabbableElements(container)[0] ?? null;
}

/**
 * Returns the last tabbable element inside `container`, or `null`.
 */
export function getLastTabbable(container: HTMLElement): HTMLElement | null {
  const elements = getTabbableElements(container);
  return elements[elements.length - 1] ?? null;
}
