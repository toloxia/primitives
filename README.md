# @toloxia-beta/primitives

[![CI](https://github.com/toloxia/primitives/actions/workflows/ci.yml/badge.svg)](https://github.com/toloxia/primitives/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/%40toloxia-beta%2Fprimitives)](https://www.npmjs.com/package/@toloxia-beta/primitives)
[![npm downloads](https://img.shields.io/npm/dm/%40toloxia-beta%2Fprimitives?label=downloads)](https://www.npmjs.com/package/@toloxia-beta/primitives)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](./LICENSE)
![Status: beta](https://img.shields.io/badge/status-beta-orange.svg)
![Node.js](https://img.shields.io/badge/Node.js-24.15%2B%20on%2024.x%20%7C%2026%2B-green.svg)

Framework-neutral HTML, CSS, and DOM utilities for web interfaces. Use native
HTML where the browser already provides the interaction, and add a small
behavior module for composite controls such as tabs, menus, trees, and
comboboxes. The package has no runtime dependencies and does not require React.

> [!WARNING]
> **Beta, version 0.6.0.** APIs and behavior may change before 1.0. Pin the
> version you use and test it in your own application. Take extra care before
> adopting it across a large organization, in business-critical products, or in
> regulated environments. Check keyboard and screen-reader behavior in the
> browsers your users rely on.

## Install

```sh
npm install @toloxia-beta/primitives
```

The package is ESM. Use a bundler or an import map for bare package imports.
Package development and builds require Node.js 24.15 or later in the 24.x
line, or Node.js 26 or later. The regular ESM output targets ES2024; the
standalone CDN bundle targets ES2022.

## Quick start

Import the optional CSS and the automatic behavior entry from your app's
JavaScript or TypeScript entry point:

```ts
import "@toloxia-beta/primitives/style";
import "@toloxia-beta/primitives/components/auto";
```

The stylesheet styles native controls with `tx-*` classes. The automatic
entry binds `tlx-*` tags and initializes the composite behavior families once
the document is ready. It does not create a global object. You can also use
ordinary HTML with `data-tlx-*` attributes and initialize only the families
you need.

For example, the CSS layer styles native form controls without replacing their
built-in behavior:

```html
<label for="name">Name</label>
<input id="name" class="tx-input" name="name" required>
<button class="tx-button" type="submit">Save</button>
```

Composite controls need a behavior module. The `tlx-*` element surface is
unregistered light DOM; the automatic entry binds it for you:

```html
<tlx-tabs aria-label="Views">
  <tlx-tab data-panel="overview" aria-selected="true">Overview</tlx-tab>
  <tlx-tab data-panel="details">Details</tlx-tab>
</tlx-tabs>
<tlx-tab-panel id="overview">Overview content</tlx-tab-panel>
<tlx-tab-panel id="details" hidden>Details content</tlx-tab-panel>
```

If you only need tabs, bind the elements and initialize that family:

```ts
import "@toloxia-beta/primitives/elements";
import { initTabs } from "@toloxia-beta/primitives/components/tabs";

initTabs();
```

Initializers are idempotent. Call the relevant initializer again with a new
subtree after your router or application inserts markup. Element binding also
observes new `tlx-*` tags, but behavior modules do not automatically initialize
new composites. Server-side imports and initializer calls are safe and have no
DOM effect. Initialize components in the browser after their markup exists.

## CDN

The build produces a standalone ESM entry and a combined stylesheet. After
version `0.6.0` is published to npm and available on jsDelivr, load the pinned
assets directly:

```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/@toloxia-beta/primitives@0.6.0/dist/cdn/style.css"
>
<script
  type="module"
  src="https://cdn.jsdelivr.net/npm/@toloxia-beta/primitives@0.6.0/dist/cdn/auto.js"
></script>
```

The CDN entry binds `tlx-*` elements and initializes the behavior families.
Pin a version in the URL and update it deliberately. The URLs will not serve
this release until the npm package is published and jsDelivr has picked it up.
For individual families, configurable setup, or tree-shaken imports, use the
package exports instead.

## What's included

- **Native styles:** cascade layers for design tokens, focus, motion, forced
  colors, and native controls. Import the full stylesheet or a layer such as
  `@toloxia-beta/primitives/style/tokens`.
- **Composite behaviors:** opt-in modules for tabs, menus, listboxes,
  comboboxes, trees, calendars, date pickers, toasts, and other families.
- **DOM utilities:** live-region announcements, tabbable-element queries,
  scroll locking, capability checks, and calendar date arithmetic.

Behavior state is exposed through ARIA and `data-*` attributes. Selection
changes emit bubbling `tlx:change` events; menu activation emits
`tlx:select`. The modules do not ship component styling. Style the markup and
state attributes with your own CSS or Tailwind.

## Browser support

The package targets modern browsers and includes no polyfills. Some features
use browser APIs such as Popover, native dialog, and CSS anchor positioning.
Check the required capabilities for the features you use and provide a
fallback when your supported browsers need one. The CSS also uses cascade
layers, logical properties, `:focus-visible`, custom properties, and
`light-dark()`.

## Documentation

This README covers installation, browser requirements, package exports, and
CDN use. Further project documentation is available in the repository:

- [Native markup patterns](./nativePatterns.md)
- [Architecture](./ARCHITECTURE.md)
- [Migration guide](./MIGRATION.md)
- [Changelog](./CHANGELOG.md)

## Project

The source repository is [toloxia/primitives](https://github.com/toloxia/primitives).
See [CONTRIBUTING.md](./CONTRIBUTING.md) for development setup and
[SECURITY.md](./SECURITY.md) for vulnerability reports. The package is
licensed under [Apache-2.0](./LICENSE).
