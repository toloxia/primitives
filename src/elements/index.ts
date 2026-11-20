/**
 * The `tlx-*` element surface: unstyled light-DOM elements that carry
 * behavior contracts while real native controls (or plain inspectable
 * structure) do the platform work.
 *
 * Importing this module BINDS every registry tag in the current document:
 * that is its side effect and the reason `sideEffects` in `package.json`
 * lists it:
 *
 * ```js
 * import "@toloxia-beta/primitives/elements";
 * ```
 *
 * After the import, `<tlx-switch>`, `<tlx-tree>`, and the rest of the
 * registry carry their roles, and wrappers guarantee their native control.
 * Elements rendered later bind on arrival through the module's observer.
 * `initTlxElements()` is exported for callers who want the function form;
 * it is idempotent, so calling it after the import only binds new nodes.
 *
 * Pair it with the behaviors (which bind the tag names): either
 * `initComponents()` per family, or `@toloxia-beta/primitives/components/auto`,
 * which imports this module for you.
 *
 * @packageDocumentation
 */

import { canUseDOM } from '../internal/env.ts';
import { initTlxElements } from './bind.ts';

export { initTlxElements };

if (canUseDOM) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initTlxElements());
  } else {
    initTlxElements();
  }
}
