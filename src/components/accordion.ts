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

function initAccordions(root: ParentNode = document): void {
  for (const group of root.querySelectorAll<HTMLElement>('tlx-accordion, [data-tlx-accordion]')) {
    if (group.dataset.tlxAccordionBound === 'true') continue;
    group.dataset.tlxAccordionBound = 'true';

    const single = group.dataset.tlxType !== 'multiple';

    group.addEventListener('toggle', (event) => {
      if (!single) return;
      const target = event.target;
      if (!(target instanceof HTMLDetailsElement) || !target.open) return;
      if (!group.contains(target)) return;

      for (const item of group.querySelectorAll<HTMLDetailsElement>('details[open]')) {
        if (item !== target) item.open = false;
      }
    }, true); // details toggle does not bubble; capture it at the group
  }
}

export { initAccordions };
