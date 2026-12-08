import { queryIncludingRoot } from '../internal/query.ts';

/**
 * Pagination: a derived page window over a total — the list of page
 * buttons, ellipses, bound-state arrows, and the current-page state that
 * hand-written pagers always get wrong.
 *
 * Markup contract:
 *
 * ```html
 * <tlx-pagination data-total="12" data-page="2" aria-label="Pagination"></tlx-pagination>
 * ```
 *
 * `data-total` is the page count, `data-page` the current page (1-based),
 * `data-siblings` the window on each side of the current page (default 1,
 * maximum 50).
 * The module renders Previous/Next buttons (inline SVG chevrons, labeled
 * for assistive tech), the first and last page, the sibling window, and
 * ellipsis spans where pages are skipped. The active button carries
 * `aria-current="page"`; the arrows disable at the bounds.
 *
 * Clicking a page dispatches `tlx:change` (detail: `{ page }`) on the
 * element and mirrors the choice into `data-page`; setting `data-page`
 * (or `data-total`) from the outside re-renders, so routing or state can
 * drive it without re-creating the element. Rendered parts carry
 * `data-tlx-pagination-prev|next|page|ellipsis` hooks for styling.
 */

const DEFAULT_SIBLINGS = 1;
const MAX_SIBLINGS = 50;

function chevron(direction: 'prev' | 'next'): string {
  const path = direction === 'prev' ? 'M10 3 5 8l5 5' : 'm6 3 5 5-5 5';
  return `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}" /></svg>`;
}

/** Pages to render: first, last, and the sibling window, gaps > 1 become ellipses. */
export function pageWindow(page: number, total: number, siblings: number): Array<number | 'ellipsis'> {
  const safeInteger = (value: number) => Number.isNaN(value) ? 0 : Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.floor(value)));
  total = safeInteger(total);
  page = Math.max(1, safeInteger(page));
  siblings = Math.min(MAX_SIBLINGS, safeInteger(siblings));
  if (total === 0) return [];
  page = Math.min(page, total);
  const slots = siblings * 2 + 5;
  if (total <= slots) return Array.from({ length: total }, (_, index) => index + 1);

  // Keep the same number of slots at the bounds and in the middle.
  // This prevents the next control jumping as the window changes.
  if (page <= siblings + 3) {
    return [...Array.from({ length: slots - 2 }, (_, index) => index + 1), 'ellipsis', total];
  }
  if (page >= total - siblings - 2) {
    return [1, 'ellipsis', ...Array.from({ length: slots - 2 }, (_, index) => total - (slots - 3) + index)];
  }
  const out: Array<number | 'ellipsis'> = [1, 'ellipsis'];
  for (let value = page - siblings; value <= page + siblings; value += 1) out.push(value);
  out.push('ellipsis', total);
  return out;
}

function parseAttribute(element: HTMLElement, name: string, fallback: number): number {
  const raw = element.getAttribute(name);
  const value = raw === null ? Number.NaN : Number.parseInt(raw, 10);
  return Number.isFinite(value) ? Math.min(Number.MAX_SAFE_INTEGER, value) : fallback;
}

function renderPager(host: HTMLElement): void {
  const total = Math.max(1, parseAttribute(host, 'data-total', 1));
  const siblings = Math.max(0, parseAttribute(host, 'data-siblings', DEFAULT_SIBLINGS));
  const page = Math.min(Math.max(1, parseAttribute(host, 'data-page', 1)), total);
  // Writing only on change: the attribute observer re-renders on data-page
  // writes, and setAttribute with an identical value still mutates, which
  // would loop the observer against this render.
  if (host.dataset.page !== String(page)) host.dataset.page = String(page);

  const doc = host.ownerDocument;
  const focused = doc.activeElement instanceof HTMLElement && host.contains(doc.activeElement)
    ? doc.activeElement
    : null;
  const focusSelector = focused?.hasAttribute('data-tlx-pagination-prev')
    ? '[data-tlx-pagination-prev]'
    : focused?.hasAttribute('data-tlx-pagination-next')
      ? '[data-tlx-pagination-next]'
      : focused?.hasAttribute('data-tlx-pagination-page')
        ? `[data-tlx-pagination-page="${focused.getAttribute('data-tlx-pagination-page')}"]`
        : null;

  const prev = doc.createElement('button');
  prev.type = 'button';
  prev.setAttribute('data-tlx-pagination-prev', '');
  prev.setAttribute('aria-label', 'Previous page');
  prev.disabled = page <= 1;
  prev.innerHTML = chevron('prev');

  const next = doc.createElement('button');
  next.type = 'button';
  next.setAttribute('data-tlx-pagination-next', '');
  next.setAttribute('aria-label', 'Next page');
  next.disabled = page >= total;
  next.innerHTML = chevron('next');

  const slotWidth = `${Math.max(3, String(total).length + 1)}ch`;
  host.replaceChildren(prev);
  for (const entry of pageWindow(page, total, siblings)) {
    if (entry === 'ellipsis') {
      const ellipsis = doc.createElement('span');
      ellipsis.style.display = 'inline-block';
      ellipsis.style.width = slotWidth;
      ellipsis.style.textAlign = 'center';
      ellipsis.setAttribute('data-tlx-pagination-ellipsis', '');
      ellipsis.setAttribute('aria-hidden', 'true');
      ellipsis.textContent = '…';
      host.append(ellipsis);
      continue;
    }
    const button = doc.createElement('button');
    button.type = 'button';
    button.setAttribute('data-tlx-pagination-page', String(entry));
    button.setAttribute('aria-label', `Page ${entry}`);
    if (entry === page) button.setAttribute('aria-current', 'page');
    button.textContent = String(entry);
    button.style.boxSizing = 'border-box';
    button.style.width = slotWidth;
    host.append(button);
  }
  host.append(next);
  if (focusSelector !== null) {
    const replacement = host.querySelector<HTMLButtonElement>(focusSelector);
    const fallback = host.querySelector<HTMLButtonElement>('[aria-current="page"]');
    (replacement !== null && !replacement.disabled ? replacement : fallback)?.focus();
  }
}

function initPaginations(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  for (const host of queryIncludingRoot<HTMLElement>(root, 'tlx-pagination, [data-tlx-pagination]')) {
    if (host.dataset.tlxPaginationBound === 'true') continue;
    host.dataset.tlxPaginationBound = 'true';

    const state = () => {
      const total = Math.max(1, parseAttribute(host, 'data-total', 1));
      const page = Math.min(Math.max(1, parseAttribute(host, 'data-page', 1)), total);
      const siblings = Math.max(0, parseAttribute(host, 'data-siblings', DEFAULT_SIBLINGS));
      return { page, key: JSON.stringify([total, page, siblings]) };
    };
    let renderedKey = '';
    const render = () => {
      const { key } = state();
      renderPager(host);
      renderedKey = key;
    };

    const notify = (page: number) => {
      if (host.dataset.page === String(page)) return;
      host.dataset.page = String(page);
      render();
      host.dispatchEvent(new CustomEvent('tlx:change', { detail: { page }, bubbles: true, composed: true }));
    };

    host.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const pageButton = target.closest<HTMLElement>('[data-tlx-pagination-page]');
      if (pageButton !== null) {
        notify(Number.parseInt(pageButton.getAttribute('data-tlx-pagination-page')!, 10));
        return;
      }
      const total = Math.max(1, parseAttribute(host, 'data-total', 1));
      const page = parseAttribute(host, 'data-page', 1);
      if (target.closest('[data-tlx-pagination-prev]') !== null) notify(Math.max(1, page - 1));
      else if (target.closest('[data-tlx-pagination-next]') !== null) notify(Math.min(total, page + 1));
    });

    // External drivers (a router setting data-page) re-render the window.
    const observer = new MutationObserver(() => {
      const { page, key } = state();
      if (key !== renderedKey || host.dataset.page !== String(page)) render();
    });
    observer.observe(host, { attributes: true, attributeFilter: ['data-page', 'data-total', 'data-siblings'] });

    render();
  }
}

export { initPaginations };
