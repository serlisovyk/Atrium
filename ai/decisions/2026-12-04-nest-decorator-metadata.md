# Decorator metadata and CommonJS output in the API

Date: 2026-12-04 · Status: accepted

## Context

NestJS finds what to inject from the constructor types that TypeScript writes as decorator metadata
(`experimentalDecorators` with `emitDecoratorMetadata`). The rest of the repo is ESM-only, with
`verbatimModuleSyntax` and the `consistent-type-imports` lint rule, and its tooling emits no such
metadata. An injected class is used only as a type, so an `import type` would erase it: the metadata
becomes `Object` and the app fails at startup. NestJS 11 and its CLI build CommonJS; NestJS 12 ships
as ES modules, and `nestjs-zod` supports NestJS up to 11.

## Decision

- Only `apps/api/tsconfig.json` turns on `experimentalDecorators` and `emitDecoratorMetadata`.
- SWC compiles the API (the Nest CLI builder, `.swcrc`) with legacy decorators and their metadata to
  CommonJS in `dist`; the package has no `"type"` field. Vitest runs the same transform through
  `unplugin-swc`; `tsc` only checks types.
- An injected class is imported as a value. No lint rule is switched off for it: with type-aware
  linting `consistent-type-imports` reads both flags and skips a file that has decorators.
- One lint exception for `apps/api`: `no-extraneous-class` allows a decorated class, because a module
  class is empty by design.
- `@atrium/shared` stays ESM: the API loads it through `require`, which Node 24 allows.
- NestJS stays on 11. Moving to 12 means ESM output for the API and a `nestjs-zod` that supports it:
  a new record.

## Consequences

- An `import type` on an injected class is a runtime bug that neither `tsc` nor ESLint reports; the
  e2e test that builds the app from `AppModule` catches it.
- `@atrium/shared` must not use top-level `await`, and is built before the API runs or is tested.
- Rejected: ESM output for the API now (NestJS 11 tooling targets CommonJS, and Node's ESM needs file
  extensions in imports, against `ai/rules/style.md`); `tsc` as the emitter (it needs a second tool
  to rewrite the aliases); switching `consistent-type-imports` off for the API (it would stop guarding
  the files without decorators).
