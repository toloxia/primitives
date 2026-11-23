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

  it('is idempotent per element', () => {
    document.body.innerHTML =
      '<tlx-breadcrumb><ol><li><span>Here</span></li></ol></tlx-breadcrumb>';
    initBreadcrumbs();
    initBreadcrumbs();
    expect(document.querySelectorAll('[aria-current]').length).toBe(1);
  });
});
