<p align="center">
  <a href="https://toloxia.tech">
    <picture>
      <img alt="Toloxia" src="https://toloxia.tech/wordmark.svg" height="90">
    </picture>
  </a>
</p>

<h1 align="center">@toloxia-beta/primitives</h1>

<p align="center">
[![CI](https://github.com/toloxia/primitives/actions/workflows/ci.yml/badge.svg)](https://github.com/toloxia/primitives/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](./LICENSE)
![Node](https://img.shields.io/badge/node-%3E%3D24-green.svg)
![No React](https://img.shields.io/badge/dependencies-0-informational.svg)
</p>

The framework-neutral web platform layer for the Toloxia UI ecosystem: CSS tokens,
native-control styling, and a handful of dependency-free DOM utilities. It has no
React, no Next.js, and no build-time framework assumptions, so a plain
HTML/CSS project can use it directly.

## What this package is

This is the layer **below** React. Everything here is either pure CSS or plain
JavaScript that attaches behavior the browser does not expose to markup alone.

- **CSS**: cascade layers, design tokens, `:focus-visible`, reduced-motion,
  forced-colors and high-contrast support, RTL-safe logical layout, and neutral
  styling for native controls through `tx-*` classes.
- **DOM utilities**: a live-region announcer, tabbable-element queries, a
  modal scroll-lock, and pure calendar arithmetic. Server-safe; each no-ops
  where there is no DOM.

It deliberately does **not** wrap ordinary HTML. There is no `<Button>` component
and no JavaScript behind a `<button>`: native HTML already provides focus,
keyboard activation, and form association. See [NATIVE-PATTERNS.md](./NATIVE-PATTERNS.md).

## Framework boundaries

```text
@toloxia-beta/primitives        framework-neutral: HTML + CSS + native browser behavior
        ↑
@toloxia-beta/primitives-react  React behavioral primitives
        ↑

```

React state, context, portals, controlled components, roving tabindex, and focus
management belong in `@toloxia-beta/primitives-react`, not here. Any React framework
or bundler consumes `@toloxia-beta/primitives-react` directly; there is no separate
package per framework.

## Install

```sh
npm install @toloxia-beta/primitives
```

## Use the CSS

Import the whole layer set once, in cascade order:

```css
@import "@toloxia-beta/primitives/style";
```

Or pull individual layers (`@toloxia-beta/primitives/style/tokens`,
`…/base`, `…/focus`, `…/native-controls`, `…/motion`). Re-skin every native
control by overriding the tokens in your own `:root`.

```html
<button class="tx-button" type="submit">Save</button>
```

## Use the components

For the families whose behavior plain markup cannot carry (tabs, menus,
combobox, tree, toasts, calendar, and friends), the package ships unstyled
behavior modules over two equivalent markup tiers.

The `tlx-*` element tier is the authoring surface: behavior binds onto
the tags, styling stays entirely yours:

```html
<tlx-tabs>
  <tlx-button role="tab" data-panel="p1" aria-selected="true">First</tlx-button>
  <tlx-button role="tab" data-panel="p2">Second</tlx-button>
</tlx-tabs>
<tlx-tab-panel id="p1">…</tlx-tab-panel>
<tlx-tab-panel id="p2" hidden>…</tlx-tab-panel>

<tlx-select name="size" aria-label="Size">
  <tlx-option value="s">Small</tlx-option>
  <tlx-option value="m" aria-selected="true">Medium</tlx-option>
</tlx-select>

<tlx-switch>Email me release notes</tlx-switch>

<script type="module">
  import "@toloxia-beta/primitives/elements";       // binds every tlx-* tag
  import { initComponents } from "@toloxia-beta/primitives/components/auto";
</script>
```

```css
/* your stylesheet: the state is inspectable, so target it directly */
tlx-switch { display: inline-flex; }
tlx-switch[data-state="checked"] { background: var(--tx-accent); }
tlx-tree-item[aria-selected="true"] { font-weight: 600; }
```

Wrappers (`tlx-button`, `tlx-switch`, …) contain a real native control,
created if absent, used as authored if present, so keyboard, form, and
screen-reader behavior stay native. Composites (`tlx-tree`, `tlx-menu`,
`tlx-select`, …) get their ARIA role when the elements module binds them;
nothing uses shadow DOM or `ElementInternals`, so the DOM you see is the
DOM the browser sees. Tag names are kebab-case because HTML element names
are case-insensitive: the parser lowercases every tag, so `<tlx-switch>`
is what the DOM, DevTools, and your CSS selectors all show. Author it the
way you would read it.

`tlx-button` and `tlx-input` also *hoist*, which is what lets them stand in
for a composite's native part. `role`, `tabindex`, and the `data-value` /
`data-panel` / `data-tlx-*` hints the behavior modules query move from the
host onto the control inside it, so `<tlx-button role="tab">` gives you a
real `<button role="tab">` for the tabs module to rove, focus, and announce
— one tab stop, not two. `aria-*` moves too but keeps a mirrored copy on
the host, so `[aria-selected]` and Tailwind's `aria-selected:` still match
the element you wrote; focus lives on the control, so reach it with
`focus-within:`. `id`, `class`, and `style` never move: the host stays your
styling surface, which is why the element tier pairs panels with
`data-panel` rather than an `id` convention.

The native tier stays fully supported: plain HTML with ARIA roles and
`data-tlx-*` hints works without the elements module and degrades
gracefully without JavaScript:

```html
<div role="tablist" data-tlx-tabs>
  <button role="tab" aria-selected="true">First</button>
  <button role="tab">Second</button>
</div>
```

Every `init<Family>(root?)` is idempotent, so call it again after rendering
new markup. The contract matches `@toloxia-beta/primitives-react` (ARIA state,
`data-state="open|closed"`, `tlx:change` events), and the full family list
with markup examples lives in the docs under Components. Styling with
Tailwind is a first-class option: state lives in attributes, so
`aria-pressed:` and `data-[state=open]:` variants style everything
directly (see the Tailwind page in the docs). AI agents: read AGENTS.md.

## Use the DOM utilities

```js
import { announce, lockScroll, getTabbableElements } from "@toloxia-beta/primitives";

const unlock = lockScroll();            // lock the page behind an overlay
announce("3 files uploaded", { politeness: "polite" });
unlock();                               // restore scroll, reference-counted
```

Probe the platform (never the user agent) to choose a native path or a JS
fallback: server-safe, each returns `false` where there is no DOM:

```js
import { supportsPopover, supportsNativeDialog } from "@toloxia-beta/primitives";

if (!supportsNativeDialog()) {
  // fall back to a JS-managed modal
}
```

Selective subpath imports are available: `@toloxia-beta/primitives/announce`,
`@toloxia-beta/primitives/focus/tabbable`, `@toloxia-beta/primitives/dom/scroll-lock`,
`@toloxia-beta/primitives/capabilities`, `@toloxia-beta/primitives/date`, and
`@toloxia-beta/primitives/components` (also `…/components/<family>` and
`…/components/auto`). The package is
ESM, side-effect-free except for its stylesheets, and tree-shakeable.

## Accessibility & browser support

Native semantics first: focus rings use `:focus-visible`; motion respects
`prefers-reduced-motion`; forced-colors and `prefers-contrast` are handled;
direction comes from logical properties so one sheet serves RTL. Requires a
baseline of evergreen browsers (Chrome/Edge 105+, Safari 15.4+, Firefox 121+),
chosen for `:has`, cascade layers, `light-dark()`, and popover/dialog support.

## Migration & versioning

`0.4.0` is an architecture redefinition: the React primitives moved to
`@toloxia-beta/primitives-react`. See [MIGRATION.md](./MIGRATION.md).

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md): the native-first rule and layer boundaries.
- [NATIVE-PATTERNS.md](./NATIVE-PATTERNS.md): what the platform gives you before any JS.
- [MIGRATION.md](./MIGRATION.md): upgrading from 0.3.x.
- [CHANGELOG.md](./CHANGELOG.md): release history.

## License

Apache-2.0.
