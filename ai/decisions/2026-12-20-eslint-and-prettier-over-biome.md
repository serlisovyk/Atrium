# ESLint and Prettier stay, Biome is not added

Date: 2026-12-20 · Status: accepted

## Context

Biome (2.6.11) formats and lints the whole repo in about a second, against 62 s for a cold ESLint
run and 9 to 15 s for Prettier, so it looked like a cheap speed-up. It was tried on a copy of the
repo:

- Most of the cost of ESLint is the TypeScript program of the type-aware rules. Since
  `verify-lints-and-tests-the-change` a branch lints only its changed files and the hook only the
  committed ones, so in daily work Biome saves about 2 to 3 s per commit and about a minute of CI.
- A probe file with nine typical mistakes, built on a real repository and on Prisma: ESLint
  (`strictTypeChecked`) reported all nine, Biome with every rule of its types domain turned on
  reported five. It missed an unawaited Prisma call (it does catch one on a repository method that
  declares `Promise<…>`), an array in a template literal, a useless `as`, and `throw` of a string.
- On code that ESLint passes, its typed rules gave ten false `noUnnecessaryConditions`: it reads the
  first overload of a function and misses a variable changed in a closure or a loop. Almost all its
  typed rules are nursery rules, info by default.
- The safe fix of `useImportType`, which the pre-commit hook would apply, turns an injected class
  into `import type`: the runtime break of `nest-decorator-metadata` that neither `tsc` nor a linter
  reports.
- Its markdown formatter puts a blank line inside the frontmatter of `ai/skills/*.md`.
- What it does carry over: the selectors of `no-restricted-syntax` as GritQL plugins scoped by
  globs, the role order of `api-import-order-utils-after-swagger` as glob groups of
  `organizeImports`.

## Decision

- ESLint (typescript-eslint `strictTypeChecked` and `stylisticTypeChecked`, react-hooks,
  perfectionist, `no-restricted-syntax`) lints, Prettier formats, stylelint checks the CSS. Biome is
  not added, not even as the formatter only.
- A rule the tools cannot check is not moved into prose to make room for a faster tool: the
  type-aware checks see what a reader of the code cannot.

## Consequences

- The cold full lint stays about a minute; branches avoid it through
  `verify-lints-and-tests-the-change`.
- Rejected: the full move (four of nine kinds of mistakes lost, a floating Prisma promise among
  them, plus false positives and the DI fix); the hybrid of Biome for code with ESLint for the typed
  rules and Prettier for markdown (four tools instead of three for about 0.5 s per commit and 15 s
  of CI); covering the lost checks with rules in `ai/rules` (a type fact is invisible on review).
- Look again when the typed rules of Biome leave nursery and the same probe passes (Prisma promises,
  overloads), and its markdown keeps the frontmatter.
