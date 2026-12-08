import { queryIncludingRoot } from '../internal/query.ts';

/**
 * Accordion: group behavior over `<details>` markup. The browser already
 * expands and collapses each item natively; the only thing plain HTML
 * cannot express is an accordion *type*: exactly one panel open at a time,
 * closing the others when one opens.
 *
 * Markup contract:
 *
 * ```html
 * <div data-tlx-accordion data-tlx-type="single">
 *   <details name="shipping" open>
 *     <summary>Shipping address</summary>
 *     …
 *   </details>
 *   <details name="shipping">
 *     <summary>Delivery method</summary>
 *     …
 *   </details>
 * </div>
 * ```
 *
 * `data-tlx-type="single"` (the default) closes the other members of the
 * group when one opens; `data-tlx-type="multiple"` leaves each free. The
 * native `name` attribute already gives the one-open-at-a-time behavior on
 * engines that support it, so the module only fills the gap where it is
 * missing; the `toggle` listener stays passive either way.
 */

function initAccordions(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  for (const group of queryIncludingRoot<HTMLElement>(root, 'tlx-accordion, [data-tlx-accordion]')) {
    if (group.dataset.tlxAccordionBound === 'true') continue;
    group.dataset.tlxAccordionBound = 'true';

    const single = group.dataset.tlxType !== 'multiple';

    // Each header remains in the Tab sequence; arrow keys optionally move
    // among headers without changing their disclosure state.
    const triggers = (): HTMLElement[] => Array.from(group.querySelectorAll<HTMLElement>('details > summary:first-child'))
      .filter((summary) => summary.closest('tlx-accordion, [data-tlx-accordion]') === group);
    group.addEventListener('keydown', (event) => {
      if (event.defaultPrevented || !(event.target instanceof HTMLElement)) return;
      const items = triggers();
      const index = items.indexOf(event.target);
      if (index < 0) return;
      let next = index;
      if (event.key === 'ArrowDown') next = (index + 1) % items.length;
      else if (event.key === 'ArrowUp') next = (index + items.length - 1) % items.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = items.length - 1;
      else return;
      event.preventDefault();
      const trigger = items[next];
      if (trigger !== undefined) {
        trigger.focus();
      }
    });

    group.addEventListener('toggle', (event) => {
      if (!single) return;
      const target = event.target;
      if (!(target instanceof HTMLDetailsElement) || !target.open) return;
      if (target.closest('tlx-accordion, [data-tlx-accordion]') !== group) return;

      for (const item of group.querySelectorAll<HTMLDetailsElement>('details[open]')) {
        if (item !== target && item.closest('tlx-accordion, [data-tlx-accordion]') === group) item.open = false;
      }
    }, true); // details toggle does not bubble; capture it at the group
  }
}

export { initAccordions };
