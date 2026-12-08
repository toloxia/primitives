import { queryIncludingRoot } from '../internal/query.ts';

/**
 * Breadcrumb: the trail element. Native `<nav><ol>` already carries the
 * structure; `tlx-breadcrumb` IS the nav landmark (role stamped at
 * registration, `aria-label` from the author) and stamps
 * `aria-current="page"` on the LAST crumb when nothing else claims it, so
 * the one piece of state authors always forget is automatic.
 *
 * Markup contract:
 *
 * ```html
 * <tlx-breadcrumb aria-label="Breadcrumb">
 *   <ol>
 *     <li><a href="/">Home</a></li>
 *     <li><a href="/projects">Projects</a></li>
 *     <li><span>Atlas</span></li>  <!-- last crumb: current page -->
 *   </ol>
 * </tlx-breadcrumb>
 * ```
 *
 * An authored `aria-current` anywhere in the trail wins and is left
 * untouched. Separators are the stylesheet's business (the docs recipe
 * draws them with `li + li::before`).
 */

function initBreadcrumbs(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  for (const nav of queryIncludingRoot<HTMLElement>(root, 'tlx-breadcrumb, [data-tlx-breadcrumb]')) {
    if (nav.dataset.tlxBreadcrumbBound === 'true') continue;
    nav.dataset.tlxBreadcrumbBound = 'true';
    if (!nav.hasAttribute('role')) nav.setAttribute('role', 'navigation');

    // Only stamp when the author has not placed aria-current anywhere:
    // their placement is deliberate and wins.
    if (nav.querySelector('[aria-current]') !== null) continue;
    const list = nav.querySelector<HTMLElement>('ol, ul');
    const items = Array.from((list ?? nav).children).filter((child): child is HTMLElement => child instanceof HTMLElement && child.tagName === 'LI');
    const lastItem = items.at(-1);
    const current = Array.from(lastItem?.querySelectorAll<HTMLElement>('a, span') ?? [])
      .find((candidate) => candidate.closest('li') === lastItem && candidate.closest('[aria-hidden="true"]') === null);
    current?.setAttribute('aria-current', 'page');
  }
}

export { initBreadcrumbs };
