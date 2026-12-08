# Migration

The package is available as `@toloxia-beta/primitives`.

## v0.5.x → v0.6.0

The `tlx-*` element surface is additive: import
`"@toloxia-beta/primitives/elements"` (or keep using
`"@toloxia-beta/primitives/components/auto"`, which now binds the elements
too) and author `<tlx-tree>` instead of `<ul role="tree" data-tlx-tree>`
where you prefer it. The `data-tlx-*` attribute tier is unchanged, still
supported, and suitable for server-rendered markup. Composite interactions
still require their behavior modules in the browser.

Tags are kebab-case, the one element-name spelling HTML preserves through
the parser. If you tried a 0.6.0 prerelease written in the earlier
PascalCase form (`<tlxTree>`), rename it to `<tlx-tree>`; no published
version used the old spelling. Attribute names (`data-tlx-*`), ARIA, and
event names (`tlx:change`, `tlx:select`) are unchanged.

Two behavior changes to know about:

- Menus follow the state-menu convention: activating `menuitemcheckbox` or
  `menuitemradio` no longer closes the menu. Scripts that closed the menu
  themselves on `tlx:select` should only do that for plain `menuitem`s.
- `rovingSet` now guarantees exactly one `tabindex="0"` item even when
  markup authors none. If you styled against "no tab stop until first
  focus", re-check.

# Migration: v0.3.x → v0.4.0

Version 0.4.0 redefines what `@toloxia-beta/primitives` is. The React component and
behavior layer it used to contain now lives in a separate package,
`@toloxia/react-primitives`, and `@toloxia-beta/primitives` is the framework-neutral
HTML/CSS platform underneath it.

This is a breaking change. `@toloxia-beta/primitives` stays on `0.x`, where a minor
bump carries breaking changes; the React package starts at `0.1.0`.

## What moved

Everything that used React moved to `@toloxia/react-primitives`, unchanged:

- the primitive components: `Button`, `Dialog`, `Popover`, `Tooltip`, `Tabs`,
  `Accordion`, `Menu`, `Select`, `Combobox`, `Slider`, `Toast`, `Calendar`,
  `DatePicker`, `Tree`, and the rest of the families;
- the behavioral foundations: controlled state, ids, refs, event composition,
  focus scope, dismissal, portals, positioning, collections, roving tabindex,
  presence.

What stays in `@toloxia-beta/primitives` is the platform layer: the CSS
(tokens, base, focus, native controls, motion, forced-colors), plus the pure
DOM utilities `announce`, `lockScroll`, `getTabbableElements`, and the
`date` module. The React package does not import the CSS; consuming the
platform stylesheet is independent.

## If you imported the React primitives

Rewrite the specifier. The exported names are identical.

```diff
- import { Button, Dialog, Tabs } from "@toloxia-beta/primitives";
+ import { Button, Dialog, Tabs } from "@toloxia/react-primitives";
```

```diff
- import { DialogContent } from "@toloxia-beta/primitives/components/dialog";
+ import { DialogContent } from "@toloxia/react-primitives/components/dialog";
```

Then install the new package:

```sh
npm install @toloxia/react-primitives
```

`@toloxia/react-primitives` keeps the same narrow `"use client"` boundaries, so
importing one interactive primitive into a Next.js Server Component tree still
works with no wrapper, and unrelated server-rendered UI still never enters the
client graph.

## If you use the primitives from plain HTML/CSS

Nothing to do, and you are now guaranteed not to receive React. This package
ships zero framework dependencies. Add the stylesheet and the `tx-*` classes:

```css
@import "@toloxia-beta/primitives/style";
```

## If you styled against the old package

The old `@toloxia-beta/primitives` shipped no CSS and no class names (it was
headless). If you built a styled layer on its React components, repoint to
`@toloxia/react-primitives`; the component APIs, `render` props, and data-state
attributes are unchanged.
