# Architecture: @toloxia-beta/primitives

## Position

`@toloxia-beta/primitives` is the framework-neutral platform layer of the Toloxia UI
stack. It sits below every framework binding and above the browser. It has no
dependencies: not React, not any framework, not any styling layer.

```text
applications (React, Next.js, plain HTML/CSS)
        │
        ├── @toloxia-beta/primitives-react   (React behavior)
        │
        └─────────────── @toloxia-beta/primitives    (this package: HTML + CSS)
```

A plain HTML/CSS project installs only this package and pulls no framework code.
A React project may use this package for the stylesheet and
`@toloxia-beta/primitives-react` for behavior; the two are independent.

## The native-first rule

Each capability is checked against the platform before anything is built here.
If HTML or CSS provides it, we use the native feature and add only styling; we
do not create a JavaScript abstraction around `<button>`, `<dialog>`, `<details>`,
`<select>`, `<progress>`, or `<input>`. See [NATIVE-PATTERNS.md](./NATIVE-PATTERNS.md).

JavaScript appears only where a browser capability genuinely needs it:
`announce` (live regions must predate their message), `focus/tabbable` (the tab
order is not queryable from CSS), `dom/scroll-lock` (layout-preserving modal
lock), and `date` (pure calendar arithmetic). Each is dependency-free and
server-safe: it no-ops where there is no DOM.

## The element surface

Since 0.6.0 the behavior layer has an authoring surface of light-DOM `tlx-*`
elements, alongside the older `data-tlx-*` attribute markup, which stays fully
supported. Tags are kebab-case (`<tlx-tree>`, `<tlx-switch>`) because HTML
element names are case-insensitive: the parser lowercases every tag, so a
PascalCase authoring form would arrive in the DOM as `tlxtree` — unreadable in
DevTools and unmatchable by eye. Kebab-case is the one spelling that survives
the round trip identically in the source, the DOM, the CSS selector, and the
docs. Custom-element registration is now legal for these names, but the
surface deliberately stays unregistered: one scan-and-bind pass (plus one
observer per document for elements rendered later) attaches roles and wrapper
contracts to the parsed tags, which keeps every `tlx-*` tag an ordinary
unknown element that any other library or framework can style, upgrade, or
replace without a registration conflict. The model:

```text
native HTML  →  TLX enhancement  →  light DOM  →  ARIA + data-state  →  your CSS / Tailwind
```

Two categories, and the distinction is the design:

- **Native-control wrappers** (`tlx-button`, `tlx-input`, `tlx-checkbox`,
  `tlx-radio`, `tlx-switch`, `tlx-slider`) wrap a real native control.
  The control keeps keyboard, form, IME, and screen-reader behavior; the
  wrapper exists so one element carries the authoring surface, a
  documented set of forwarded attributes, and mirrored state
  (`data-state`, `data-value`, `data-disabled`) a stylesheet can target.
  A wrapper never replaces the control's behavior.
- **Composite primitives** (`tlx-tree`, `tlx-menu`, `tlx-tabs`,
  `tlx-toolbar`, `tlx-select`, and the rest of the registry) exist only
  where no single native element carries the interaction. They get their
  ARIA role at bind time and the behavior modules bind by tag name.

Rules the surface follows, and why:

- **Hoisting keeps one interactive element per role.** A wrapper is chrome
  around a control, so two focusable elements would mean two tab stops.
  `tlx-button` and `tlx-input` therefore move `role`, `tabindex`, and the
  `data-value` / `data-panel` / `data-activation` / `data-tlx-*` hints the
  behaviors query onto the control, which is what lets `<tlx-button role="tab">`
  be roved, focused, and announced as the real `<button role="tab">` it
  contains. `aria-*` moves too but leaves a mirrored copy on the host, so
  state selectors still read the element the author wrote. `id`, `class`,
  and `style` never move: the host stays the styling surface.
- **Light DOM, no shadow roots.** The whole point is an inspectable,
  stylable DOM; shadow boundaries would break both.
- **No `ElementInternals` for ARIA or state.** Roles are ordinary
  attributes. Screen-reader audit tooling still cannot reliably query
  internals-carried semantics (W3C aria issue #2663), and "ARIA as
  visible state" is the package's styling contract.
- **One registry, one scanner.** The registry lists every tag with its
  contract and is the single documentation source for what exists; tags
  not in it do not exist. `initTlxElements()` binds each parsed tag once
  (WeakSet-guarded), so re-calling it or re-rendering never double-binds.
- **No-JS tier intact.** Before binding, `tlx-*` markup renders its text
  content but has no behavior; `style/elements.css` keeps the layout
  sane. Applications that need markup-only semantics use the native tier
  (native controls + `data-tlx-*` attributes).

## Styling model

- **Cascade layers.** All rules live in named `@toloxia*` layers declared in a
  fixed order (`layers.css`). A later layer wins, so an application's own layer
  overrides component defaults without `!important`.
- **Tokens over literals.** The styles depend only on CSS custom properties in
  `tokens.css`, which are intentionally neutral structural values, not a brand.
  Styled layers re-skin every native control by overriding `:root`.
- **Logical properties throughout.** Direction comes from `inline`/`block`
  physical-mapping properties, so one sheet is correct for RTL; the only two
  `[dir="rtl"]` selectors are paint positions with no logical equivalent (the
  switch thumb's X translation and the select chevron's background position).
- **Progressive enhancement states.** `:focus-visible` for keyboard focus,
  `prefers-reduced-motion` for motion, `forced-colors` and `prefers-contrast`
  for high contrast, `light-dark()` for scheme.

## Boundaries and packaging

ESM, `sideEffects` limited to the stylesheets and the element-binding entry
(`/elements`), so the JS utilities tree-shake fully and are only loaded
when a real bundler can drop them. Every utility is reachable both from the
root barrel and a subpath (`/announce`, `/focus/tabbable`, `/dom/scroll-lock`,
`/date`, `/elements`, `/components/*`). Types are
emitted alongside the JS. The public CSS is registered as a fallow entry point
(`.fallowrc.json`) so the whole stylesheet is treated as reachable API, not dead
files.

## Deliberate separations

### Rejected dependencies: chenglou/pretext

We evaluated [chenglou/pretext](https://github.com/chenglou/pretext), a
pure-JS multiline text measurement engine, for measurement-driven UI work
(predicting text heights without reflow). The idea does not meet this
package's zero-tradeoff bar for an unstyled primitive layer: it adds a real
bundle cost for everyone, its accuracy contract excludes exactly what
unstyled consumers use (`system-ui`, variable fonts, `font-feature-settings`,
bidi text), and our components have no measurement problem CSS cannot
express (`interpolate-size`, grid animation, anchor positioning). Credit to
the project for a genuinely novel API; it is an excellent tool for canvas
rendering and virtualized text, which this package does not do. No
performance claims are made either way without benchmarks.

### React

This package does **not** depend on `@toloxia-beta/primitives-react`, and
`@toloxia-beta/primitives-react` does **not** depend on this package at build time.
The two sit on either side of the framework boundary. A handful of pure
helpers (`date`, `tabbable`, `announce`, an env capability check) therefore exist
in both packages. This is intentional: keeping the React layer self-contained
means it has no lockstep version dependency on the platform layer and the
platform layer can be installed with no framework at all. The duplication is a
few framework-free functions at a hard boundary, not shared behavioral logic.
