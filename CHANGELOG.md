# Changelog

Changes to `@toloxia-beta/primitives`, newest first.

## 0.6.0 (unreleased)

- **Changed:** prepared the beta release as `@toloxia-beta/primitives@0.6.0`, with the source repository at `github.com/toloxia/primitives`.
- **Changed:** source, test, and build filenames use camelCase. Existing published kebab-case package subpaths remain available as aliases.
- **Changed:** updated development dependencies to current stable releases and pinned pnpm 12.29.0; contributor setup uses the same package-manager version.
- **Changed:** popup fixtures reflect the DOM emulator's hidden popover behavior.
- **Fixed:** changing from automatic to a fixed theme removes the system-theme listener, and `autoInit: true` clears a previous opt-out.
- **Added:** standalone `dist/cdn/auto.js` and `dist/cdn/style.css` assets for CDN or self-hosted use.
- **Fixed:** editing a combobox clears its previous selection; date pickers can bind after their required parts arrive, and drawer IDs containing quotes are supported.
- **Fixed:** manual tabs restore the selected tab on re-entry, cancelled and disabled activations are ignored, and pagination avoids a duplicate render after page changes.
- **Fixed:** tree activation does not repeat while a key is held, and button-based tree items support keyboard navigation.

- **Changed:** pagination limits sibling windows to 50 pages per side to bound rendering work.
- **Fixed:** menu, context-menu, and navigation-menu triggers bind when their panels arrive later.
- **Fixed:** carousel controls scroll only their own strip, nested tree controls do not activate their parent, and calendar End and modified navigation keys follow their intended behavior.
- **Fixed:** combobox filtering preserves authored hidden options, and initial keyboard navigation keeps the active option when the popup opens.
- **Fixed:** folded notifications are inert, focused notifications stay accessible, and child transitions no longer prematurely remove a dismissing toast.
- **Fixed:** comboboxes, file fields, and OTP inputs bind when their controls arrive after the host. OTP state also follows prefilled values and form resets.
- **Fixed:** external labels activate wrapped checkboxes and radios, and custom selects restore the selected option's keyboard tab stop after a change or reset.
- **Fixed:** drawer clicks inside the panel keep it open, hover tooltips dismiss on Escape, and bubbling toast events create one notification.
- **Fixed:** navigation menus handle repeated clicks and light dismissal without reopening from a pending hover.
- **Fixed:** tabs honor authored `aria-controls`, tree selection survives collapsing and selecting visible items, and resize handles apply drag deltas to the correct panel.

- **Fixed:** carousel keyboard reachability, RTL and rapid navigation, reduced motion, and autoplay focus handling.
- **Fixed:** pagination focus restoration, nested accordions, resize cancellation, and switch drag cancellation.
- **Fixed:** submenu activation and expanded state, tooltip hoverability, and toast pause coordination.
- **Fixed:** file drops respect disabled and single-file controls; custom selects reflect disabled state into their form mirror.
- **Fixed:** calendar year and focused-day navigation, tree disabled-child traversal, and listbox initial and disabled states.

- **Fixed:** listbox and custom select typeahead keep the roving tab stop aligned with keyboard focus.

- **Fixed:** decorative skeletons use the valid presentation role by default.

- **Fixed:** carousel slide and indicator state when its offset parent differs from its scroll container.

- **Fixed:** disabled toggles and tabs, toolbar focus navigation and nested keyboard handling, and popup reopening after trigger dismissal.

- **Fixed:** disabled menu items no longer activate, and Space activates a focused item once.
- **Fixed:** custom select form reset restores the initial selection, and explicit accessible names reach the trigger and listbox.
- **Fixed:** initializers include a matching root and safely no-op without a document.
- **Fixed:** the automatic component entry is retained by bundlers and can be imported without a document.

The `tlx-*` element surface: the package becomes "Radix-style primitives,
as HTML". Tags are kebab-case (`<tlx-tree>`, `<tlx-switch>`) — the spelling
HTML element names round-trip through unchanged, since the parser lowercases
every tag and a PascalCase form would surface in the DOM as `tlxtree`. What
you author is what DevTools and your CSS selectors show. Custom-element
registration is legal for hyphenated names, but these tags stay unregistered:
behavior binds through a scan plus one document observer, so a `tlx-*` tag
remains an ordinary element any other library can own. Styling stays yours.

- **Added:** the `./elements` subpath. One import binds every `tlx-*` tag
  in the document (idempotent, light DOM, no shadow roots, no
  `ElementInternals`; elements rendered later bind on arrival).
  Two categories: native-control wrappers (`tlx-button`, `tlx-input`,
  `tlx-checkbox`, `tlx-radio`, `tlx-switch`, `tlx-slider`) guarantee a
  real native control inside, forward documented attributes, and mirror
  state back as `data-state`/`data-value`/`data-disabled`; composite
  primitives (`tlx-tree`, `tlx-menu`, `tlx-tabs`, `tlx-listbox`,
  `tlx-toolbar`, and the rest of the registry) get their ARIA role at
  bind time and hand off to the behavior modules by tag name. The
  `data-tlx-*` attribute tier stays fully supported as the native/no-JS
  surface.
- **Added:** `hoist` on the `tlx-button` and `tlx-input` wrapper contract.
  `role`, `tabindex`, and the `data-value` / `data-panel` /
  `data-activation` / `data-tlx-*` hints the behavior modules query move
  from the host onto the native control, so `<tlx-button role="tab">` is a
  real `<button role="tab">` for `initTabs` to rove, focus, and announce:
  one tab stop, not two. `aria-*` moves with a mirrored copy left on the
  host, so `[aria-selected]` and Tailwind's `aria-selected:` still match
  what you wrote; focus lives on the control, so reach it with
  `focus-within:`. `id`, `class`, and `style` never move. Hoisting is off
  for the wrappers that mirror `state` (checkbox, radio, switch, slider),
  whose mirror owns `data-value` on the host.
- **Added:** `initToolbars`, roving-tabindex toolbar behavior for
  `tlx-toolbar` / `[role="toolbar"][data-tlx-toolbar]` with native
  interactive children, RTL-aware arrows, vertical orientation, and
  Home/End. Text controls keep their caret keys.
- **Added:** `initSelects` and `tlx-select`, the custom-popup select built
  from `tlx-option` children: accessible trigger, `[popover]` listbox,
  keyboard navigation with typeahead, disabled-option skipping, a hidden
  native `<select>` mirror for form participation, and `tlx:change`.
  The platform `<select>` remains the recommended default when its popup
  is acceptable.
- **Changed:** menu activation now follows the state-menu convention:
  activating `menuitemcheckbox` or `menuitemradio` updates state and
  keeps the menu open; only plain `menuitem`s close.
- **Fixed:** `rovingSet` always leaves exactly one tab stop (a set with
  no authored `tabindex="0"` used to end up with none, making menubars
  and toolbars unreachable by Tab).
- **Changed:** tree, listbox, and menu items accept the `value`
  attribute as the element-tier spelling of `data-value`
  (`<tlx-tree-item value="src">`).
- **Added:** `style/elements.css`, structural display defaults for the
  unknown-element flash, in the `toloxia.base` layer. Layout only; no
  visual opinions.

## 0.5.1 (unreleased)

Interaction fixes and the switch drag affordance.

- **Added:** `initSwitches` (`components/switch`), the optional drag
  affordance for `role="switch"` checkboxes: press the thumb, it follows
  the pointer (`--tlx-switch-progress`, RTL-aware), the visual state
  previews across the midpoint, and release commits with a real `change`
  event. Plain clicks and keyboard activation are untouched; a cancelled
  pointer restores the pre-drag value.
- **Added:** `navigation-menu` triggers that are links (`<a>`) now toggle
  their panel on click: `popovertarget` is button-only in HTML, so a
  link trigger previously opened on hover/focus only. Fragment links do
  not jump the scroll position; modified clicks keep browser semantics.
- **Added:** the context-menu module publishes `data-tlx-context-position`
  on pointer-placed opens, so consumer CSS can switch from trigger-anchored
  placement to the `--tlx-context-x/y` variables without the
  anchor-in-var-fallback trap.
- **Fixed:** `tx-select` now paints a dropdown chevron: `appearance: none`
  had removed the native indicator and nothing replaced it, leaving a
  text field that happens to open a picker. RTL flips the chevron.
- **Fixed:** `tx-dialog` gains a max-block-size with internal scrolling,
  so tall content cannot escape the viewport.

## 0.5.0 (2026-10-03)

The unstyled component layer: behavior for every UI family the ecosystem
ships, in framework-free HTML plus JavaScript.

- New `./components` subpath (also re-exported from the root barrel): one
  module per family, each an idempotent `init<Family>(root?)` that wires
  declarative markup discovered by ARIA roles and `data-tlx-*` hints.
  Shipped families: tabs, menu, menubar, context-menu, listbox, combobox,
  tree, toast, calendar, date-picker, input-otp, toggle, toggle-group,
  resizable, file-field. `initComponents` runs all of them;
  `./components/auto` self-initializes on load.
- The contract matches `@toloxia/react-primitives`: ARIA attributes carry
  state, `data-state="open|closed"` marks poppable parts, `tlx:change`
  events carry values. Poppable panels ride the Popover API (light dismiss,
  `Esc`, top layer); CSS anchor positioning places context menus.
- Families the browser already covers (`<details>`, `<dialog>`, `[popover]`,
  native controls) stay markup-only and are documented in
  nativePatterns.md, not given JavaScript.
- Zero dependencies, unchanged. 51 new behavior tests on jsdom fixtures.
- Deep audit pass over every module. Found and fixed: `aria-disabled="false"`
  parts were filtered out of navigation (and `aria-hidden="false"` was treated
  as hidden); hidden-by-stylesheet items are now detected via
  `checkVisibility()`; first-letter typeahead repeats cycle matches instead of
  wedging on a two-letter prefix; tabs ignore clicks on disabled tabs, swap
  arrows in RTL, and no longer fire `tlx:change` during initial
  reconciliation; menubar ArrowDown opens the focused menu; submenu triggers
  get `aria-controls`/`aria-haspopup` wiring and ArrowRight lands on the
  child's first item; listbox clicks move the roving stop and Shift-click
  selects a range anchored at the markup's selection; combobox ignores a
  stale `aria-activedescendant` on Enter, resets the highlight after
  filtering, and never opens an empty panel; tree pulls focus back when a
  focused subtree collapses, splits Enter (open) from Space (select), and
  announces Ctrl-A; calendar renders explicit row roles, keeps a tab stop
  when the selection is off-grid, walks months with PageUp/PageDown and weeks
  with Home/End, announces month changes, and defaults to the current month
  with a correctly 0-based month; input-otp rejects non-digit input;
  toggle-group owns `aria-pressed` outright (no per-button double management,
  so allow-none clears) and ignores disabled buttons; toasts wait for their
  exit transition (400 ms fallback) before leaving the DOM; resizable drags
  against the container box with an RTL mirror.
- 26 regression tests pin every fix above (113 total).

## 0.4.0 (2026-09-21)

Architecture redefinition. This package is now the **framework-neutral web
platform layer**: HTML/CSS native patterns, CSS tokens and styling, and a small
set of dependency-free DOM utilities. It carries no React, Next.js, or styled
layer dependency.

### Changed (breaking)

- **React primitives removed.** Every React component and behavioral foundation
  moved to `@toloxia/react-primitives`, unchanged. Update
  imports: `@toloxia-beta/primitives` → `@toloxia/react-primitives`. The exported
  names and `"use client"` boundaries are identical. See
  [MIGRATION.md](./MIGRATION.md).
- **No framework dependencies.** `react`, `react-dom`, and `@floating-ui/react-dom`
  are gone. The dependency count is zero, so a plain HTML/CSS consumer never
  pulls React.

### Added

- **CSS layer** (`@toloxia-beta/primitives/style`, plus per-layer subpaths): cascade
  layers, neutral tokens, `:focus-visible`, `prefers-reduced-motion`,
  `forced-colors`/`prefers-contrast`, RTL-safe logical layout, and neutral
  styling for native controls via `tx-*` classes.
- **DOM utilities** (framework-free, server-safe): `announce`, `lockScroll`,
  `focus/tabbable`, and the pure `date` calendar module, reachable from the root
  barrel and subpaths.
- **Capability detection** (`@toloxia-beta/primitives/capabilities`): native-feature
  probes: `supportsNativeDialog`, `supportsPopover`, `supportsAnchorPositioning`,
  `supportsCustomizableSelect`, `supportsInterestInvokers`, `supportsAriaNotify`,
  `supportsScrollbarGutter`, so progressive enhancement is gated on the platform,
  never on UA sniffing. `lockScroll` now shares the `scrollbar-gutter` probe.
- [nativePatterns.md](./nativePatterns.md) and
  [MIGRATION.md](./MIGRATION.md).

### Retained

- The behavior of every primitive is unchanged: it now lives one layer up in
  `@toloxia/react-primitives`. Nothing was rewritten during the move.

## 0.3.0 (unreleased)

Part 3 deep re-audit (2026-09-13): adversarial re-read of every family
against fresh platform research, form participation, submenus, and a
real-bundler tree-shaking proof.

### Added

- **Form participation:** `Checkbox`, `Switch`, and `RadioGroup`/`Radio`
  with a `name` submit through hidden native inputs
  (`NativeFormInput` foundation), native `FormData` submission,
  constraint validation (`required`), and form-reset restoration
  (returning to `defaultValue`, with the change callback firing once so
  application state can follow the DOM). `Select` mirrors a hidden native
  `<select>` (not the shared proxy) whose option list always includes the
  current value, so it submits before the popup ever opens.
- **Menu submenus:** `Menu.Sub`/`Menu.SubTrigger`/`Menu.SubContent` (also
  re-exported as `ContextMenuSub*`/`MenubarSub*`). The submenu is the same
  engine anchored one level deeper: Escape closes the innermost menu only,
  item activation and Tab close the whole chain (focus lands relative to
  the root trigger), ArrowLeft (RTL: ArrowRight) closes the submenu and
  refocuses its trigger, and submenus compose to any depth.
- **Select:** controlled `open`/`defaultOpen`/`onOpenChange`; Escape
  restores the pre-open value after arrow browsing; a printable character
  on the trigger opens and jumps to the first match; Alt+ArrowUp commits;
  Tab closes and moves focus to the next tab stop; field wiring reaches
  the trigger inside a `FieldRoot`.
- **Listbox:** Shift+Arrow range extension (multi-select), typeahead
  searches from the active option and cycles on repeated characters (also
  Menu, Select, Tree).
- **Tree:** multi-select modifiers, Shift+Arrow extends the selection
  from the anchor, Ctrl/⌘+Space toggles without moving the anchor.
- **Calendar:** `weekStartsOn` accepts every weekday (0-6, Saturday-start
  locales included); horizontal arrows mirror in RTL.
- **Foundations:** `announce()` and the singleton announcer extracted to
  `src/announce/` (shared with the toast viewport, which now announces
  adds through the persistent region, the reliable path on engines that
  ignore live regions inserted with their content); `KeyboardBinding.condition`;
  `useFocusScope`'s `onTabOut` receives the native event (Shift+Tab
  direction); `useFieldWiring` extracted to the field foundation;
  `findTypeaheadMatch` (search-from-active helper).

### Changed

- `RadioGroup` renders a `<div role="radiogroup">` (was renderless) and
  accepts element attributes + `render`; the previous renderless form left
  `role="radio"` items without a required radiogroup parent.
- Disabled `Tabs.Trigger`s stay focusable with `aria-disabled` (was native
  `disabled`, which removed them from the a11y tree).
- `Toggle` and `ToggleGroupItem` render `type="button"` (was the browser
  default `submit`, every click inside a form submitted it).
- `FieldGroup`, `NavigationMenu`, and `InputOTP` keep their context and
  primitive-owned internals (`children`, the OTP hidden input) through
  `render` composition (the provider now wraps the composed element).
- Consumer `onKeyDown`/`onFocus` on `Radio` and `ToggleGroupItem` compose
  with the primitive's keyboard behavior instead of silently replacing it.
- `InputOTP` slots ignore input while an IME composition is in progress;
  a `FieldRoot`'s `invalid` state propagates to the group.
- HoverCard/DatePicker render state reports the live `open` flag during
  the exit window; DatePicker exit animations actually play (the outer
  presence gate now owns the node ref).
- The `announce()` flush falls back to a timeout in hidden tabs (rAF never
  fires there).
- `useStableId` documentation: `useId`'s format is implementation-defined
  and changed across React 18/19.0 → 19.1 → 19.2 (`:R0:` → `«R0»` →
  `_R_0_`); never parse it.

### Fixed

- The Combobox popup's `aria-labelledby` referenced an id no element
  rendered (the input resolves its id from field wiring), the popup now
  reads the input's actual id.
- `Select` typeahead could commit a disabled option.
- `ContextMenu`'s positioner now receives `open`, so a new open never
  flashes the previous gesture's coordinates.
- Menubar ArrowLeft in an open menu opens the previous top-level menu (was
  close-and-refocus, an APG deviation).
- Dialog's missing-title dev warning no longer fires when the dialog is
  named with `aria-label`/`aria-labelledby`; NavigationMenu warns when its
  `nav` landmark is unnamed; HoverCard carries the Tooltip's trigger
  tab-stop warning.
- `scripts/verify-barrel-names.mjs` had never run green since the
  directory restructure (a boolean-assignment bug produced doubled paths);
  `scripts/verify-tree-shaking.mjs` added, real esbuild production
  bundles prove barrel imports equal subpath imports with zero cross-family
  leakage (markers validated against the full-barrel reference).

## 0.2.0 (unreleased)

Rebuild (2026-09-12): the package was rebuilt end to end on the same contracts.

### Added

- **Foundations:** `DirectionProvider`/`useDirection` (RTL with logical
  placement mapping in the positioner), `usePresence`/`Presence`
  (mount/unmount CSS-animation coordination with a time-bound safety net),
  focus-outside detection and interception wrapper events on
  `useDismissable` (`onEscapeKeyDown`/`onPointerDownOutside`/
  `onFocusOutside`/`onInteractOutside`, preventable), `FocusScopeEvent`
  (`onOpenAutoFocus`/`onCloseAutoFocus`), `TooltipProvider` delay group,
  `announce()` singleton + `LiveRegion`.
- **Components:** Toast (queue, pause-on-hover/focus/hidden-tab, swipe +
  non-drag alternatives), NavigationMenu (APG disclosure pattern), Tree
  (APG treeview: levels, expansion, selection, `*`), ScrollArea
  (native-first, viewport tab stop only when overflowing per ACT 0ssw9k,
  opt-in `aria-hidden` bars), Meter, Status, Separator, AspectRatio,
  FileField (labelled input + dropzone), Form (thin), FieldGroup,
  Breadcrumb, Pagination, Stepper.
- **Upgrades:** Listbox multi-select (toggle, Shift-ranges, Ctrl/⌘+A,
  selection independent of focus); Slider range (two thumbs, clamped
  spans, RTL arrows); Combobox built-in `filter` +
  `autocomplete="list"|"both"` inline completion; Dialog
  dismissal/focus interception props; `data-state` on every overlay
  surface; positioner `open` option (isPositioned resets between
  closes).

### Changed

- `mergeRefs` supports React 19 cleanup-returning function refs (dual
  mode; cleanup replaces the `null` call for such refs).
- Scroll lock rebuilt: `scrollbar-gutter: stable` first (padding fallback,
  both only when a scrollbar was removed), real `container` semantics,
  iOS/iPadOS touchmove guard (WebKit ignores overflow:hidden; bug 153852,
  iOS 26 regression).
- Outside-press dismissal deferred to `click` for touch pointers (scrolls
  no longer dismiss); Escape/focus-outside ignore IME composition.
- Positive-`tabindex` elements now order first in `getTabbableElements`
  (browser tab-order rule); typeahead ignores IME composition; roving
  arrows read direction from `DirectionProvider` (no per-event
  getComputedStyle).
- All overlay surfaces stay mounted through declared exit animations and
  unmount immediately when none is declared (backwards compatible).
- `ToastManager.show` options omit `id` (the manager mints it).

### Verification

- 531 tests in 36 files (was 390/27), including renderToString→hydrateRoot
  round-trips for the new families, axe scans, layer/focus composition
  regressions, and commit-count benchmarks.

## 0.1.0

Initial audited state of the headless, unstyled primitive layer.

- 21 primitive component families (Button, Toggle, ToggleGroup, Field,
  Input, Textarea, Checkbox, Switch, RadioGroup, Collapsible, Accordion,
  Tabs, Dialog, AlertDialog, Popover, Tooltip, Menu, Listbox, Select,
  Progress, VisuallyHidden) on 15 foundations (controlled state, SSR-safe
  ids, ref/event composition, focus scope, dismissal layer stack, portal,
  positioning, collections, roving tabindex, typeahead, field wiring,
  scroll lock).
- One composition contract: every part accepts a `render` prop (element or
  function form).
- React `>=18` peer (tested against 19); `@floating-ui/react-dom` is the
  only runtime dependency.
- 195 tests (unit, SSR/hydration, axe-core); measured tree-shaking
  (Dialog ≈ 1.2 KB gzipped, full package ≈ 27 KB gzipped).

### Changed (still 0.1.0, unreleased)

- **React Server Component compatibility:** every module whose transitive
  closure touches client-only React APIs now carries a `"use client"` banner
  (13 foundation modules, 16 interactive components). Before this, any RSC
  importing the package crashed at build, the barrel evaluates every
  re-export, and `create-collection.tsx` calls `createContext` at module
  scope. Caught by the Part 5 clean consumer's `next build`
  (`TypeError: (0 , c.createContext) is not a function`); enforced by
  `tests/dist-boundaries.test.ts`.
- **Split `useMergedRefs` out of `refs/merge-refs.ts`** into
  `refs/use-merged-refs.ts`: the hook needs the client runtime while
  `mergeRefs` must stay callable from server-rendered paths
  (`composition/render.tsx` uses it for Button, Progress, VisuallyHidden).
  Public exports are unchanged; `merge-refs.ts` is now banner-free and
  emits no dead `import {} from 'react'` edge.
