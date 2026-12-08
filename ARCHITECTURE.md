# Architecture: @toloxia-beta/primitives

`@toloxia-beta/primitives` is a framework-neutral package with no runtime dependencies. It provides three layers:

```text
Application markup and styles
        |
        +-- Optional CSS layers: tokens, native controls, focus and motion
        +-- Behavior modules: composite interaction and state
        +-- DOM utilities: announcements, focus queries, scroll lock, dates
        |
        +-- Browser HTML, CSS and DOM APIs
```

## Native-first behavior

Use native controls when the browser provides the required interaction. The package adds optional styling to elements such as `button`, `input`, `select`, `details`, and `dialog`. Composite interactions such as tabs, menus, and trees use opt-in behavior modules for keyboard navigation and state coordination. [nativePatterns.md](./nativePatterns.md) describes the available patterns.

## Markup and initialization

Components accept two markup tiers. The element tier uses unregistered `tlx-*` tags. The elements module binds roles and creates native controls inside wrapper tags where needed. It uses light DOM and leaves roles, ARIA state, and styling hooks visible in the document. The native tier uses ordinary HTML with roles and `data-tlx-*` attributes.

The elements module observes the document for new tags. Behavior modules initialize matching roots and their descendants when called; they do not observe inserted components. Initializers are idempotent, so an application can call them again after inserting markup. With no document, initializer calls and imports of the automatic entry do nothing.

`tlx-button` and `tlx-input` move interactive attributes onto their native controls so composite behaviors act on the focusable element. The host keeps styling attributes and mirrors relevant ARIA state. Other wrappers mirror native control state onto the host. No wrapper uses a shadow root or `ElementInternals`.

## CSS

The optional stylesheet declares cascade layers in a fixed order. Neutral custom properties let applications supply their own values. Focus styles use `:focus-visible`; reduced-motion and forced-color rules are provided by the corresponding layers. Logical properties support both text directions.

## Packaging

The package is ESM with public root and subpath exports. CSS files, the element-binding entry, and the automatic component and CDN entries are marked as side effects. Importing the root entry alone does not initialize the document. Types are emitted alongside JavaScript. The CDN build combines the CSS layers and bundles the automatic entry without package imports. No polyfills are included; check the browser capabilities required by each feature before relying on it.

## Source organization

Implementation stays grouped by behavior under `src/announce`, `src/components`,
`src/date`, `src/dom`, `src/elements`, and `src/focus`. Shared public declarations live
under `src/interfaces` and `src/types`, following the same feature areas. Interfaces
describe object contracts; `types` holds unions, aliases, and other non-interface
declarations. Feature modules re-export their declarations where they are part of the
public API, while `src/index.ts` remains the package entry point.
