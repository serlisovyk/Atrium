# `packages/ui` is built by Vite like `shared`

Date: 2026-12-04 · Status: accepted (not implemented)

## Context

The own component library (`2026-12-04-own-components-and-css-modules.md`) lives in `packages/ui`
and is used by the web app. A package can reach its consumer as source, to be compiled by the
consumer, or as a build.

## Decision

- `packages/ui` is built by Vite in library mode, like `packages/shared`: types come from
  `src/index.ts`, code from `dist/index.js`, and all styles (tokens, reset, every component's CSS
  Module) go to one stylesheet, `dist/styles.css`.
- Inside the package the alias is `@ui/*`; the web app imports the package by name, never by path.
- The package knows nothing of routing, i18n or the API: every visible string is a prop.

## Consequences

- The web app does not compile another package's path aliases or CSS Modules; it imports a finished
  component and one stylesheet.
- The build order is the same as for `shared`: `pnpm build` goes before the consumer's tests and
  typecheck.
- A change in `packages/ui` reaches the web app after a rebuild of the package.
- Rejected: exporting the source (the web app would have to compile the package's aliases and CSS
  Modules, tying two Vite configs together and showing errors in the wrong package).
