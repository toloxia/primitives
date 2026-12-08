import { describe, expect, it } from 'vitest';

import { initPaginations, pageWindow } from '@primitives/components/pagination';

describe('pagination', () => {
  it('builds a window with ellipses where pages are skipped', () => {
    expect(pageWindow(5, 12, 1)).toEqual([1, 'ellipsis', 4, 5, 6, 'ellipsis', 12]);
    expect(pageWindow(1, 12, 1)).toEqual([1, 2, 3, 4, 5, 'ellipsis', 12]);
    expect(pageWindow(2, 12, 1)).toEqual([1, 2, 3, 4, 5, 'ellipsis', 12]);
    expect(pageWindow(12, 12, 1)).toEqual([1, 'ellipsis', 8, 9, 10, 11, 12]);
    expect(pageWindow(3, 3, 1)).toEqual([1, 2, 3]);
  });

  it('keeps the window and slot widths constant as pages change', () => {
    for (const siblings of [0, 1, 2]) {
      const lengths = Array.from({ length: 20 }, (_, index) => pageWindow(index + 1, 20, siblings).length);
      expect(new Set(lengths).size).toBe(1);
    }
    document.body.innerHTML = '<tlx-pagination data-total="99" data-page="1"></tlx-pagination>';
    const host = document.querySelector<HTMLElement>('tlx-pagination')!;
    initPaginations();
    const widths = () => [...host.querySelectorAll<HTMLElement>('[data-tlx-pagination-page], [data-tlx-pagination-ellipsis]')].map(slot => slot.style.width);
    expect(new Set(widths()).size).toBe(1);
    host.querySelector<HTMLButtonElement>('[data-tlx-pagination-page="5"]')!.click();
    expect(new Set(widths()).size).toBe(1);
    expect(widths()).toHaveLength(7);
  });

  it('bounds a large sibling request to the number of pages', () => {
    expect(pageWindow(2, 3, 2 ** 32)).toEqual([1, 2, 3]);
    expect(pageWindow(Infinity, Infinity, 1)).toEqual([1, 'ellipsis', Number.MAX_SAFE_INTEGER - 4, Number.MAX_SAFE_INTEGER - 3, Number.MAX_SAFE_INTEGER - 2, Number.MAX_SAFE_INTEGER - 1, Number.MAX_SAFE_INTEGER]);
  });

  it('limits the window when a large total and sibling count are requested', () => {
    const pages = pageWindow(2500, 5000, 5000);
    expect(pages.length).toBeLessThanOrEqual(105);
    expect(pages).toContain(2500);
    expect(pages[0]).toBe(1);
    expect(pages[pages.length - 1]).toBe(5000);
  });

  it('bounds extreme inputs for both pageWindow and rendered buttons', () => {
    const pages = pageWindow(4503599627370495, Number.MAX_SAFE_INTEGER, Infinity);
    expect(pages.length).toBeLessThanOrEqual(105);
    expect(pages).toContain(4503599627370495);
    expect(pages[pages.length - 1]).toBe(Number.MAX_SAFE_INTEGER);

    document.body.innerHTML = '<tlx-pagination data-total="9007199254740991" data-page="4503599627370495" data-siblings="9007199254740991"></tlx-pagination>';
    initPaginations();
    const host = document.querySelector<HTMLElement>('tlx-pagination')!;
    expect(host.querySelectorAll('[data-tlx-pagination-page]').length).toBeLessThanOrEqual(103);
    expect(host.querySelector('[aria-current="page"]')?.textContent).toBe('4503599627370495');
  });

  it('renders buttons and ellipses with current-page state', () => {
    document.body.innerHTML = '';
    const host = document.createElement('tlx-pagination');
    host.setAttribute('data-total', '12');
    host.setAttribute('data-page', '5');
    document.body.append(host);

    initPaginations();

    const pages = [...host.querySelectorAll('[data-tlx-pagination-page]')].map((b) => b.textContent);
    expect(pages).toEqual(['1', '4', '5', '6', '12']);
    const ellipses = host.querySelectorAll('[data-tlx-pagination-ellipsis]');
    expect(ellipses.length).toBe(2);
    expect(ellipses[0]!.getAttribute('aria-hidden')).toBe('true');
    const current = host.querySelector('[aria-current="page"]')!;
    expect(current.textContent).toBe('5');
    const prev = host.querySelector<HTMLButtonElement>('[data-tlx-pagination-prev]')!;
    const next = host.querySelector<HTMLButtonElement>('[data-tlx-pagination-next]')!;
    expect(prev.disabled).toBe(false);
    expect(next.disabled).toBe(false);
  });

  it('moves on click, mirrors data-page, and announces tlx:change', () => {
    document.body.innerHTML = '';
    const host = document.createElement('tlx-pagination');
    host.setAttribute('data-total', '12');
    host.setAttribute('data-page', '2');
    document.body.append(host);
    initPaginations();

    const events: number[] = [];
    host.addEventListener('tlx:change', (event) => {
      events.push((event as CustomEvent<{ page: number }>).detail.page);
    });

    host.querySelector<HTMLElement>('[data-tlx-pagination-page="3"]')!.click();
    expect(host.dataset.page).toBe('3');
    expect(events).toEqual([3]);
    expect(host.querySelector('[aria-current="page"]')!.textContent).toBe('3');

    host.querySelector<HTMLElement>('[data-tlx-pagination-next]')!.click();
    expect(events).toEqual([3, 4]);
  });

  it('disables the arrows at the bounds and clamps clicks', () => {
    document.body.innerHTML = '';
    const host = document.createElement('tlx-pagination');
    host.setAttribute('data-total', '4');
    host.setAttribute('data-page', '1');
    document.body.append(host);
    initPaginations();

    const prev = () => host.querySelector<HTMLButtonElement>('[data-tlx-pagination-prev]')!;
    expect(prev().disabled).toBe(true);
    prev().click();
    expect(host.dataset.page).toBe('1');

    for (let i = 0; i < 6; i += 1) {
      host.querySelector<HTMLElement>('[data-tlx-pagination-next]')!.click();
    }
    expect(host.dataset.page).toBe('4');
    expect(host.querySelector<HTMLButtonElement>('[data-tlx-pagination-next]')!.disabled).toBe(true);
  });

  it('re-renders when data-page is set from the outside', async () => {
    document.body.innerHTML = '';
    const host = document.createElement('tlx-pagination');
    host.setAttribute('data-total', '12');
    host.setAttribute('data-page', '2');
    document.body.append(host);
    initPaginations();

    host.setAttribute('data-page', '9');
    // The attribute observer delivers as a microtask.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(host.querySelector('[aria-current="page"]')!.textContent).toBe('9');
    const pages = [...host.querySelectorAll('[data-tlx-pagination-page]')].map((b) => b.textContent);
    expect(pages).toEqual(['1', '8', '9', '10', '11', '12']);
  });

  it('is idempotent: re-binding does not duplicate handlers', () => {
    document.body.innerHTML = '';
    const host = document.createElement('tlx-pagination');
    host.setAttribute('data-total', '9');
    host.setAttribute('data-page', '5');
    document.body.append(host);
    initPaginations();
    initPaginations();

    host.querySelector<HTMLElement>('[data-tlx-pagination-page="6"]')!.click();
    expect(host.dataset.page).toBe('6');
    expect(host.querySelectorAll('[data-tlx-pagination-page]').length).toBe(6);
  });
  it('preserves keyboard focus across navigation and observer updates', async () => {
    document.body.innerHTML = '<tlx-pagination data-total="4" data-page="2"></tlx-pagination>';
    const host = document.querySelector<HTMLElement>('tlx-pagination')!;
    initPaginations();
    const next = host.querySelector<HTMLButtonElement>('[data-tlx-pagination-next]')!;
    next.focus();
    next.click();
    expect(document.activeElement).toBe(host.querySelector('[data-tlx-pagination-next]'));
    await Promise.resolve();
    expect(document.activeElement).toBe(host.querySelector('[data-tlx-pagination-next]'));
    (document.activeElement as HTMLButtonElement).click();
    expect(document.activeElement).toBe(host.querySelector('[data-tlx-pagination-page="4"]'));
  });

  it('does not replace buttons twice for a single page change', async () => {
    document.body.innerHTML = '<tlx-pagination data-total="4" data-page="2"></tlx-pagination>';
    const host = document.querySelector<HTMLElement>('tlx-pagination')!;
    initPaginations();
    host.querySelector<HTMLButtonElement>('[data-tlx-pagination-next]')!.click();
    const current = host.querySelector('[aria-current="page"]');
    await Promise.resolve();
    expect(host.querySelector('[aria-current="page"]')).toBe(current);
    expect(current?.textContent).toBe('3');
  });

  it('still renders external changes made during focus restoration', async () => {
    document.body.innerHTML = '<tlx-pagination data-total="4" data-page="2"></tlx-pagination>';
    const host = document.querySelector<HTMLElement>('tlx-pagination')!;
    initPaginations();
    const next = host.querySelector<HTMLButtonElement>('[data-tlx-pagination-next]')!;
    next.focus();
    host.addEventListener('focusin', () => {
      if (host.dataset.page === '3') host.dataset.total = '2';
    });
    next.click();
    await Promise.resolve();
    expect(host.dataset.page).toBe('2');
    expect(host.querySelector('[aria-current="page"]')?.textContent).toBe('2');
  });

});

