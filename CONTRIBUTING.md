# Contributing

Report reproducible bugs and propose changes in the
[issue tracker](https://github.com/toloxia/primitives/issues). For security
issues, follow [SECURITY.md](./SECURITY.md) instead of opening a public issue.
The organization [code of conduct](https://github.com/toloxia/.github/blob/main/CODE_OF_CONDUCT.md)
applies to contributions.

## Development

Clone the repository and enter the package directory:

```bash
git clone https://github.com/toloxia/primitives.git
cd primitives
```

The package is published as `@toloxia-beta/primitives`. It is in beta, so
describe any public API or behavior changes in the changelog and migration
guide when applicable.

Use Node.js 24.15 or newer in the 24.x line, or Node.js 26 or newer, and
pnpm 12.29.0. The `packageManager` field pins
the pnpm version used by CI. Snapshots of the shared TypeScript
and Oxlint configurations live in `tooling/` so a standalone clone can install
without unpublished workspace packages. Update the snapshots when adopting
changes from the shared configurations. They are not runtime dependencies.

```bash
pnpm install --frozen-lockfile
```

From the package directory after dependencies are installed:

```bash
pnpm typecheck
pnpm test
pnpm build
```

Run a single test file with `pnpm exec vitest run tests/components/toast.test.ts`,
or use `pnpm test:watch` while developing. `pnpm test:coverage` generates a
coverage report. Tests use jsdom; they do not replace testing browser-dependent
layout, focus, popovers, or animations in supported browsers.

`pnpm lint` runs the repository's Oxlint configuration. CI runs lint,
typecheck, tests, build, and a package build from a frozen lockfile. The build writes
ESM modules and declarations, copies the CSS layers, and generates the
standalone CDN assets in `dist/cdn/`. `pnpm pack` runs a clean build through
`prepack` before creating the package archive.

For behavior changes, include a regression test and document changes to
public markup, events, exports, or browser requirements. For UI behavior,
check keyboard access, focus, disabled states, and reduced motion where they
apply. Keep changes focused and describe the validation performed in the pull
request. Never include credentials or personal data in examples or fixtures.
