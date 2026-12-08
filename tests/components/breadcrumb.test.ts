import { describe, expect, it } from 'vitest';

import { initBreadcrumbs } from '@primitives/components/breadcrumb';

describe('breadcrumb', () => {
  it('stamps aria-current on the last crumb when absent', () => {
    document.body.innerHTML =
      '<tlx-breadcrumb aria-label="Breadcrumb"><ol><li><a href="#home">Home</a></li><li><a href="#p">Projects</a></li><li><span>Atlas</span></li></ol></tlx-breadcrumb>';
    initBreadcrumbs();

    const last = document.querySelector('li:last-child span')!;
    expect(last.getAttribute('aria-current')).toBe('page');
    // Earlier crumbs stay plain links.
    expect(document.querySelectorAll('[aria-current]').length).toBe(1);
  });

  it('leaves an authored aria-current untouched', () => {
    document.body.innerHTML =
      '<tlx-breadcrumb><ol><li><a href="#home" aria-current="page">Home</a></li><li><span>Atlas</span></li></ol></tlx-breadcrumb>';
    initBreadcrumbs();

    expect(document.querySelectorAll('[aria-current="page"]').length).toBe(1);
    expect(document.querySelector('li:last-child span')!.hasAttribute('aria-current')).toBe(false);
  });

  it('marks the last top-level crumb instead of a nested list item or decorative separator', () => {
    document.body.innerHTML = '<tlx-breadcrumb><ol><li><a href="/">Home</a><ul><li><span>Nested</span></li></ul></li><li><span aria-hidden="true">/</span><a href="/here">Here</a></li></ol></tlx-breadcrumb>';
    initBreadcrumbs();
    expect(document.querySelector('a[href="/here"]')!.getAttribute('aria-current')).toBe('page');
    expect(document.querySelector('span[aria-hidden]')!.hasAttribute('aria-current')).toBe(false);
    expect(document.querySelector('ul span')!.hasAttribute('aria-current')).toBe(false);
  });

  it('is idempotent per element', () => {
    document.body.innerHTML =
      '<tlx-breadcrumb><ol><li><span>Here</span></li></ol></tlx-breadcrumb>';
    initBreadcrumbs();
    initBreadcrumbs();
    expect(document.querySelectorAll('[aria-current]').length).toBe(1);
  });
});
