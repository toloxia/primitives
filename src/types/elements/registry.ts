/**
 * The public `tlx-*` element registry: every tag the library binds, with
 * the contract its binding carries.
 *
 * Tags are kebab-case (`<tlx-tree>`, `<tlx-switch>`), the one element
 * naming convention HTML actually enforces: the parser lowercases every
 * tag name, so an authored `<tlx-tree>` has the local name `tlx-tree` in
 * the DOM and in every selector. A PascalCase authoring form would render
 * as `tlxtree` — invisible in DevTools, unmatchable by eye, and impossible
 * to style without guessing at the lowercased result.
 *
 * Two kinds of entries live here:
 *
 * - **Native-control wrappers** declare a `control` (and optionally a
 *   `pick` selector for authored controls). The wrapper guarantees a real
 *   native control exists inside the element, forwards documented
 *   attributes host → control, and mirrors control state back onto the
 *   host as `data-*` attributes. The native control stays the source of
 *   truth for behavior; the wrapper is an authoring and styling surface.
 * - **Composite primitives** declare the `role` the element represents
 *   (when ARIA has one for it). Roles are written as ordinary attributes
 *   so they stay inspectable; behavior modules bind the tag names.
 *
 * This table is the single source of truth for `initTlxElements()` and
 * for documentation. Tags not in this table do not exist.
 */

/** How a wrapper mirrors its control's state onto the host element. */
export type TlxStateOf = (control: Element) => Record<string, string>;
