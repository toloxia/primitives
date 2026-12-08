/**
 * The unstyled component layer: behavior for the markup contracts that
 * plain HTML cannot carry alone, one module per family.
 *
 * Every export is an `init<Family>(root?)` that wires declarative markup
 * (discovered by ARIA roles and `data-tlx-*` hints) and is idempotent —
 * safe to call again after DOM changes. Styling is deliberately absent:
 * the contracts expose ARIA state and `data-state="open|closed"` hooks and
 * the consumer's stylesheet does the rest.
 *
 * Import everything at once:
 *
 * ```js
 * import { initComponents } from "@toloxia-beta/primitives/components";
 * initComponents();
 * ```
 *
 * …or one family (tree-shakes the rest):
 *
 * ```js
 * import { initTabs } from "@toloxia-beta/primitives/components/tabs";
 * ```
 *
 * …or self-initialize on load:
 *
 * ```js
 * import "@toloxia-beta/primitives/components/auto";
 * ```
 *
 * Families whose browser-native markup already carries the behavior
 * (`<details>`, `<dialog>`, `[popover]`, native controls) need no module
 * here; see nativePatterns.md.
 *
 * @packageDocumentation
 */

import { initAccordions } from './accordion.ts';
import { initBreadcrumbs } from './breadcrumb.ts';
import { initCalendars } from './calendar.ts';
import { initCarousels } from './carousel.ts';
import { initComboboxes } from './combobox.ts';
import { initContextMenus } from './contextMenu.ts';
import { initDrawers } from './drawer.ts';
import { initDatePickers } from './datePicker.ts';
import { initFileFields } from './fileField.ts';
import { initListboxes } from './listbox.ts';
import { initMenus } from './menu.ts';
import { initMenubars } from './menubar.ts';
import { initNavigationMenus } from './navigationMenu.ts';
import { initOtp } from './inputOtp.ts';
import { initPaginations } from './pagination.ts';
import { initResizables } from './resizable.ts';
import { initSelects } from './select.ts';
import { initSwitches } from './switch.ts';
import { initTabs } from './tabs.ts';
import { initToasters } from './toast.ts';
import { initToggles } from './toggle.ts';
import { initToggleGroups } from './toggleGroup.ts';
import { initToolbars } from './toolbar.ts';
import { initTooltips } from './tooltip.ts';
import { initTrees } from './tree.ts';

export { createCalendar, renderMonth, type CalendarParts } from './calendar.ts';
export { createToaster, type Toaster, type ToastInput } from './toast.ts';
export { pageWindow } from './pagination.ts';
export { bindPanel, rovingSet, togglePanel, wirePopupAnchor, type RovingSet, type DataState } from './shared.ts';

export {
  initAccordions,
  initBreadcrumbs,
  initCarousels,
  initCalendars,
  initComboboxes,
  initContextMenus,
  initDatePickers,
  initDrawers,
  initFileFields,
  initListboxes,
  initMenus,
  initMenubars,
  initNavigationMenus,
  initOtp,
  initPaginations,
  initResizables,
  initSelects,
  initSwitches,
  initTabs,
  initToasters,
  initToggles,
  initToggleGroups,
  initToolbars,
  initTooltips,
  initTrees,
};

/**
 * Wire every family once. Idempotent per element: already-bound parts are
 * skipped, so calling again after injecting markup only binds the new nodes.
 */
export function initComponents(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  initAccordions(root);
  initBreadcrumbs(root);
  initCarousels(root);
  initTabs(root);
  initMenus(root);
  initMenubars(root);
  initNavigationMenus(root);
  initContextMenus(root);
  initDrawers(root);
  initListboxes(root);
  initComboboxes(root);
  initTrees(root);
  initToasters(root);
  initCalendars(root);
  initDatePickers(root);
  initOtp(root);
  initPaginations(root);
  initToggles(root);
  initToggleGroups(root);
  initSelects(root);
  initToolbars(root);
  initTooltips(root);
  initResizables(root);
  initSwitches(root);
  initFileFields(root);
}
