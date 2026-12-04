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
 * `data-siblings` the window on each side of the current page (default 1).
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

function chevron(direction: 'prev' | 'next'): string {
  const path = direction === 'prev' ? 'M10 3 5 8l5 5' : 'm6 3 5 5-5 5';
  return `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}" /></svg>`;
}

/** Pages to render: first, last, and the sibling window, gaps > 1 become ellipses. */
export function pageWindow(page: number, total: number, siblings: number): Array<number | 'ellipsis'> {
  const clamp = (value: number) => Math.min(Math.max(value, 1), total);
  const wanted = new Set<number>([1, total, ...Array.from({ length: siblings * 2 + 1 }, (_, i) => clamp(page - siblings + i))]);
  const pages = [...wanted].filter((value) => value >= 1 && value <= total).sort((a, b) => a - b);

  const out: Array<number | 'ellipsis'> = [];
  let previous = 0;
  for (const value of pages) {
    if (previous !== 0 && value - previous > 1) {
      // A one-page gap is cheaper to show than to ellipsize: "3 4 5" beats
      // "3 ... 5", and small totals never collapse.
      if (value - previous > 2) out.push('ellipsis');
      else out.push(previous + 1);
    }
    out.push(value);
    previous = value;
  }
  return out;
}

function parseAttribute(element: HTMLElement, name: string, fallback: number): number {
  const raw = element.getAttribute(name);
  const value = raw === null ? Number.NaN : Number.parseInt(raw, 10);
  return Number.isFinite(value) ? value : fallback;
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

  host.replaceChildren(prev);
  for (const entry of pageWindow(page, total, siblings)) {
    if (entry === 'ellipsis') {
      const ellipsis = doc.createElement('span');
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
    host.append(button);
  }
  host.append(next);
}

function initPaginations(root: ParentNode = document): void {
  for (const host of root.querySelectorAll<HTMLElement>('tlx-pagination, [data-tlx-pagination]')) {
    if (host.dataset.tlxPaginationBound === 'true') continue;
    host.dataset.tlxPaginationBound = 'true';

    const notify = (page: number) => {
      if (host.dataset.page === String(page)) return;
      host.dataset.page = String(page);
      renderPager(host);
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
    const observer = new MutationObserver(() => renderPager(host));
    observer.observe(host, { attributes: true, attributeFilter: ['data-page', 'data-total', 'data-siblings'] });

    renderPager(host);
  }
}

export { initPaginations };
