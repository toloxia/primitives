import { describe, expect, it } from 'vitest';

import { initPaginations, pageWindow } from '@primitives/components/pagination';

describe('pagination', () => {
  it('builds a window with ellipses where pages are skipped', () => {
    expect(pageWindow(5, 12, 1)).toEqual([1, 'ellipsis', 4, 5, 6, 'ellipsis', 12]);
    expect(pageWindow(1, 12, 1)).toEqual([1, 2, 'ellipsis', 12]);
    expect(pageWindow(2, 12, 1)).toEqual([1, 2, 3, 'ellipsis', 12]);
    expect(pageWindow(12, 12, 1)).toEqual([1, 'ellipsis', 11, 12]);
    expect(pageWindow(3, 3, 1)).toEqual([1, 2, 3]);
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
    // A one-page gap renders the page, never an ellipsis.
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
    // Page 6 of 9: the trailing gap is a single page (8), so it renders
    // instead of ellipsizing: 1 ... 5 6 7 8 9 = six page buttons.
    expect(host.querySelectorAll('[data-tlx-pagination-page]').length).toBe(6);
  });
});
