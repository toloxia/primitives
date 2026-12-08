# Native patterns

The rule for this package: if the browser already does it, use the browser and
style it here: do not write a JavaScript abstraction around ordinary HTML. A
styled component library may wrap these in a framework; the platform layer does
not.

Each entry lists the native element, the `tx-*` class this package styles, and
whether any JavaScript is required.

## Native controls

| Need | Native HTML | Class | Why it is enough |
| --- | --- | --- | --- |
| Button | `<button type="button">` | `tx-button` | Focus, Enter/Space activation, `disabled`, form association are all native. |
| Link styled as a button | `<a href>` | `tx-button` | Use a real link when it navigates; a button when it acts. |
| Text field | `<input>` | `tx-input` | Validation, IME, autofill, virtual keyboards are native. |
| Multiline text | `<textarea>` | `tx-textarea` | Native resize + scroll. |
| Choice list | `<select>` | `tx-select` | The native picker is the most accessible one; only rebuild it when you truly need custom content. |
| Checkbox | `<input type="checkbox">` | `tx-checkbox` | `checked`, `indeterminate` via one property. |
| Radio group | `<input type="radio" name>` | `tx-radio` | Grouping by `name` is native. |
| Switch | `<input type="checkbox" role="switch">` | `tx-switch` | `role="switch"` over a real checkbox keeps state native. |
| Range | `<input type="range">` | `tx-range` | Keyboard, touch, and drag are native. |
| Disclosure | `<details><summary>` | `tx-disclosure` | Expand/collapse and `aria-expanded` are native. |
| Modal | `<dialog>` | `tx-dialog` | `showModal()` opens a modal with focus containment, Escape, an inert background, and `::backdrop`. |
| Popover | `[popover]` + `popovertarget` | `tx-popover` | The Popover API handles light dismiss and top-layer placement; positioning needs CSS. |
| Progress | `<progress>` | none | Native determinate/indeterminate. |
| Meter | `<meter>` | none | Native scalar measurement. |
| Group label | `<fieldset><legend>` | none | Native grouping and label association. |
| Separator | `<hr>` | none | Native thematic break. |

For a modal dialog the whole interaction is:

```html
<dialog class="tx-dialog" id="d">
  <h2>Confirm</h2>
  <button value="no">Cancel</button>
  <button value="yes">Keep</button>
</dialog>
<script type="module">
  const dialog = document.getElementById("d");
  dialog.showModal();
  dialog.addEventListener("close", () => console.log(dialog.returnValue));
</script>
```

The example uses JavaScript to call `showModal()` and handle the close event.
The browser manages modal focus and Escape. Composite controls such as menus,
listboxes, and comboboxes need their respective behavior modules.

## When JavaScript is genuinely required

- **Announcing to assistive tech** on an arbitrary event: `announce()`. A live
  region must exist before its text changes; markup alone cannot guarantee that.
- **Scroll locking and focus queries**: `lockScroll()` prevents background
  scrolling and `getTabbableElements()` finds focusable candidates. Neither
  traps focus; use a modal `<dialog>` or implement focus containment separately.
- **Calendar math**: `@toloxia-beta/primitives/date` computes month grids without
  touching a clock or timezone (server-safe).

The composite families below also need their behavior modules.

## Families that need behavior

When the platform genuinely cannot express the interaction, the behavior
lives in the `./components` subpath (re-exported from the root barrel), as
an idempotent `init<Family>(root?)` over declarative markup. Two markup
tiers bind identically: the `tlx-*` elements (import
"@toloxia-beta/primitives/elements" to bind them) and the native tier below: ARIA roles
carry semantics, `data-tlx-*` hints opt in, and styling stays yours.
The recommended tags use lowercase family-and-part names, such as
`tlx-tabs` with `tlx-tab` and `tlx-tab-panel`; native role and attribute
forms remain supported alongside older tag aliases.

| Family | Markup | Module |
| --- | --- | --- |
| Tabs | `tlx-tabs` with `tlx-tab` children + `tlx-tab-panel` (or `[role="tablist"][data-tlx-tabs]` + `[role="tabpanel"]`) | `initTabs` |
| Menu | `tlx-menu-trigger` + `tlx-menu` with `tlx-menu-item` variants and `tlx-menu-sub-trigger` | `initMenus` |
| Menubar | `tlx-menubar` + `tlx-menubar-trigger` and `tlx-menu` panels | `initMenubars` |
| Context menu | `tlx-context-menu[aria-controls="menu-id"]` region + the same menu panel (the `data-tlx-context-menu` form remains supported) | `initContextMenus` |
| Listbox | `tlx-listbox` / `tlx-listbox-option` (the older `tlx-option` remains supported) | `initListboxes` |
| Combobox | `tlx-combobox` + `tlx-combobox-input`, `tlx-combobox-list`, and `tlx-combobox-option` | `initComboboxes` |
| Custom select | `tlx-select` + `tlx-select-option` (the older `tlx-option` remains supported; native `<select>` is preferred when suitable) | `initSelects` |
| Toolbar | `tlx-toolbar` + `tlx-toolbar-item` | `initToolbars` |
| Tree | `tlx-tree`/`tlx-tree-item` / `[role="tree"][data-tlx-tree]` | `initTrees` |
| Toast | `[data-tlx-toasts]` / `tlx-toasts` region + `createToaster()` | `initToasters` |
| Calendar | `tlx-calendar` + `tlx-calendar-prev`, `tlx-calendar-next`, `tlx-calendar-month-label`, and `tlx-calendar-grid` | `initCalendars` |
| Date picker | `tlx-date-picker` + `tlx-date-picker-input`, an authored popover panel, and a calendar | `initDatePickers` |
| One-time code | `tlx-otp` with `tlx-otp-input` fields | `initOtp` |
| Toggle | `tlx-toggle` (`aria-pressed`) | `initToggles` |
| Toggle group | `tlx-toggle-group` + `tlx-toggle-group-item` | `initToggleGroups` |
| Radio group | `tlx-radio-group` + `tlx-radio-group-item` | native radio behavior |
| Accordion | `tlx-accordion` + `tlx-accordion-item` containing `<summary>` | `initAccordions` |
| Resizable | `tlx-resizable` + `tlx-resizable-handle` separator | `initResizables` |
| File field | `tlx-file-field` + `tlx-file-field-input` and `tlx-file-field-dropzone` | `initFileFields` |
| Carousel | `tlx-carousel` + `tlx-carousel-slide`, with family-named previous/next controls and indicators | `initCarousels` |
| Drawer | `tlx-drawer` + `tlx-drawer-trigger` / `tlx-drawer-close` | `initDrawers` |
| Navigation menu | `tlx-navigation-menu` + `tlx-navigation-menu-trigger` | `initNavigationMenus` |

`initComponents()` (or the `./components/auto` entry) wires all of them at
once. Each initializer includes a matching root and its descendants, and is
a no-op without a document. Reinitialize new composites after insertion; the
elements observer only binds the `tlx-*` element surface.
The state contract is ARIA-first: `aria-selected`, `aria-checked`,
`aria-expanded` are the truth, `data-state="open|closed"` marks poppable
parts, and `tlx:change` events carry values.
