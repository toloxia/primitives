/**
 * @toloxia-beta/primitives, the framework-neutral web platform layer for the
 * Toloxia UI ecosystem.
 *
 * This package is not a component library. It is the layer *below* React:
 *
 * - **CSS** (imported, not exported here): design tokens, cascade layers,
 *   `:focus-visible`, reduced-motion, forced-colors, RTL-safe logical
 *   properties, and styling for native HTML controls via `tx-*` classes.
 *   See the `style/` entry points in `package.json` and `NATIVE-PATTERNS.md`.
 * - **Minimal DOM utilities**: the few behaviors the browser does not expose
 *   to JavaScript-free markup, a live-region announcer, tabbable-element
 *   queries used by focus trapping, modal scroll-locking, and pure calendar
 *   arithmetic.
 *
 * It has no dependency on React, React DOM, Next.js, or any styling layer, so
 * a plain HTML/CSS project can consume it without installing a framework.
 * React-specific behavior lives in `@toloxia-beta/primitives-react`.
 *
 * @packageDocumentation
 */

// ─── Environment ──────────────────────────────────────────────────────────────
// Framework-neutral capability checks (never React). Server-safe.
export { DEV, canUseDOM } from './internal/env.ts';

// ─── Live-region announcements ────────────────────────────────────────────────
// Assistive-technology announcements require a persistent live region, which
// markup alone cannot guarantee. No framework involved.
export { announce, __resetAnnouncerForTests } from './announce/announce.ts';
export type { AnnounceOptions, AnnouncePoliteness } from './announce/announce.ts';

// ─── Focus / tabbability ──────────────────────────────────────────────────────
// The browser's tab-order rules are not queryable from CSS; these helpers let
// any framework (or plain JS) implement focus trapping and roving tabindex.
export {
  getFirstTabbable,
  getLastTabbable,
  getTabbableElements,
  isTabbable,
} from './focus/tabbable.ts';

// ─── Modal scroll lock ──────────────────────────────────────────────────────
// Layout-preserving background lock for native <dialog> and overlays.
export { lockScroll, __scrollLockCountForTests } from './dom/scroll-lock.ts';

// ─── Capability detection ─────────────────────────────────────────────────
// Feature probes (never UA sniffing) so a native-first layer picks the platform
// path over a JS fallback. Server-safe (each returns false with no DOM).
export {
  supportsNativeDialog,
  supportsPopover,
  supportsAnchorPositioning,
  supportsCustomizableSelect,
  supportsInterestInvokers,
  supportsAriaNotify,
  supportsScrollbarGutter,
} from './dom/capabilities.ts';

// ─── Calendar arithmetic ────────────────────────────────────────────────────
// Pure integer math on { year, month, day } triples, no clock, no timezone,
// no framework. Safe on the server; backs both native and React date UIs.
export {
  addDays,
  addMonths,
  addYears,
  civilFromDays,
  compareCalendarDates,
  dayOfWeek,
  daysFromCivil,
  daysInMonth,
  endOfWeek,
  isLeapYear,
  isSameDay,
  isoWeekOf,
  monthMatrix,
  parseISODate,
  startOfMonth,
  startOfWeek,
  toCalendarDate,
  toISODate,
  toLocalDate,
} from './date/date-math.ts';
export type { CalendarDate, CalendarMonthCell } from './date/date-math.ts';

// ─── Element surface ─────────────────────────────────────────────────────────
// `initTlxElements()` binds the kebab-case `tlx-*` authoring surface: roles,
// wrapper contracts, and one observer per document for elements rendered
// later. The root entry stays side-effect-free: importing from here does
// NOT bind — import "@toloxia-beta/primitives/elements" for the self-binding
// module.
export { initTlxElements } from './elements/bind.ts';

// ─── Unstyled component behaviors ────────────────────────────────────────────
// The behavior half of the HTML contracts plain markup cannot carry alone:
// roving focus, menus on the Popover API, filtering comboboxes, month grids,
// toasts. Markup stays declarative (roles + data-tlx-* hints); these modules
// wire it, idempotently. The `./components` subpath holds the same surface
// for tree-shaken imports; `./components/auto` self-initializes on load.
export { bindPanel, rovingSet, togglePanel, wirePopupAnchor } from './components/shared.ts';
export type { DataState, RovingSet } from './components/shared.ts';
export { initComponents } from './components/index.ts';
export { initAccordions } from './components/accordion.ts';
export { initBreadcrumbs } from './components/breadcrumb.ts';
export { initCarousels } from './components/carousel.ts';
export { initCalendars, createCalendar, renderMonth } from './components/calendar.ts';
export type { CalendarParts } from './components/calendar.ts';
export { initComboboxes } from './components/combobox.ts';
export { initContextMenus } from './components/context-menu.ts';
export { initDatePickers } from './components/date-picker.ts';
export { initDrawers } from './components/drawer.ts';
export { initFileFields } from './components/file-field.ts';
export { initListboxes } from './components/listbox.ts';
export { initMenus } from './components/menu.ts';
export { initMenubars } from './components/menubar.ts';
export { initNavigationMenus } from './components/navigation-menu.ts';
export { initOtp } from './components/input-otp.ts';
export { initPaginations, pageWindow } from './components/pagination.ts';
export { initResizables } from './components/resizable.ts';
export { initSelects } from './components/select.ts';
export { initSwitches } from './components/switch.ts';
export { initTabs } from './components/tabs.ts';
export { initToasters, createToaster } from './components/toast.ts';
export type { Toaster, ToastInput } from './components/toast.ts';
export { initToggles } from './components/toggle.ts';
export { initToggleGroups } from './components/toggle-group.ts';
export { initToolbars } from './components/toolbar.ts';
export { initTooltips } from './components/tooltip.ts';
export { initTrees } from './components/tree.ts';
export { setup } from './setup.ts';
export type { TlxSetupOptions } from './setup.ts';
