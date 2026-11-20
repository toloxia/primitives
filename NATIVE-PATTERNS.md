# Native patterns

The rule for this package: if the browser already does it, use the browser and
style it here: do not write a JavaScript abstraction around ordinary HTML. A
styled component library may wrap these in a framework; the platform layer does
not.

Each entry lists the native element, the `tx-*` class this package styles, and
whether any JavaScript is required.

## Controls without JavaScript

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
| Modal | `<dialog>` | `tx-dialog` | `showModal()` gives focus trap, `Esc`, inert backdrop, and `::backdrop`. |
| Popover | `[popover]` + `popovertarget` | `tx-popover` | The Popover API handles light dismiss and anchor positioning. |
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
  d.showModal();          // focus trapped, backdrop inert, Esc closes
  d.addEventListener("close", () => console.log(d.returnValue));
</script>
```

No focus-trap code, no `aria-modal`, no key handling. Reach for
`@toloxia-beta/primitives-react` only when you need React state, controlled props,
portals, custom content in a menu, or behavior the native element cannot give
you (a combobox, a fully custom listbox, coordinated menus).

## When JavaScript is genuinely required

- **Announcing to assistive tech** on an arbitrary event: `announce()`. A live
  region must exist before its text changes; markup alone cannot guarantee that.
- **Focus trapping for non-`<dialog>` overlays**: `lockScroll()` and
  `getTabbableElements()`. The browser does not expose its tab order to CSS.
- **Calendar math**: `@toloxia-beta/primitives/date` computes month grids without
  touching a clock or timezone (server-safe).

Everything else is HTML and CSS.

## Families that need behavior

When the platform genuinely cannot express the interaction, the behavior
lives in the `./components` subpath (re-exported from the root barrel), as
an idempotent `init<Family>(root?)` over declarative markup. Two markup
tiers bind identically: the `tlx-*` elements (import
"@toloxia-beta/primitives/elements" to bind them) and the native tier below: ARIA roles
carry semantics, `data-tlx-*` hints opt in, and styling stays yours.

| Family | Markup | Module |
| --- | --- | --- |
| Tabs | `tlx-tabs` / `[role="tablist"][data-tlx-tabs]` + `[role="tabpanel"]` | `initTabs` |
| Menu | `button[data-tlx-menu-trigger]` + `tlx-menu` / `[role="menu"][popover][data-tlx-menu]` | `initMenus` |
| Menubar | `tlx-menubar` / `[role="menubar"][data-tlx-menubar]` | `initMenubars` |
| Context menu | `[data-tlx-context-menu]` region + the same menu panel | `initContextMenus` |
| Listbox | `tlx-listbox`/`tlx-option` / `[role="listbox"][data-tlx-listbox]` | `initListboxes` |
| Combobox | `tlx-combobox` / `[data-tlx-combobox]` input + popover listbox | `initComboboxes` |
| Custom select | `tlx-select` + `tlx-option` (custom popup; native `<select>` otherwise) | `initSelects` |
| Toolbar | `tlx-toolbar` / `[role="toolbar"][data-tlx-toolbar]` | `initToolbars` |
| Tree | `tlx-tree`/`tlx-tree-item` / `[role="tree"][data-tlx-tree]` | `initTrees` |
| Toast | `[data-tlx-toasts]` / `tlx-toasts` region + `createToaster()` | `initToasters` |
| Calendar | `tlx-calendar` / `[data-tlx-calendar]` grid + label + prev/next | `initCalendars` |
| Date picker | `tlx-date-picker` / `[data-tlx-date-picker]` input + calendar panel | `initDatePickers` |
| One-time code | `[data-tlx-otp]` field set | `initOtp` |
| Toggle | `button[data-tlx-toggle]` (`aria-pressed`) | `initToggles` |
| Toggle group | `[data-tlx-toggle-group]` of toggles | `initToggleGroups` |
| Resizable | `[data-tlx-resizable]` + `[data-tlx-handle]` separator | `initResizables` |
| File field | `[data-tlx-file-field]` input + `[data-tlx-dropzone]` | `initFileFields` |

`initComponents()` (or the `./components/auto` entry) wires all of them at
once. The state contract is ARIA-first: `aria-selected`, `aria-checked`,
`aria-expanded` are the truth, `data-state="open|closed"` marks poppable
parts, and `tlx:change` events carry values.
