# Spec Test Files Plan

**Goal:** MY-439: test files are named `*.spec.ts(x)` instead of `*.test.ts(x)`. A rename: no behavior
change, no new tests, no spec.

## Author's decisions (final)

- Every `*.test.ts(x)` under `apps/*` and `packages/*` becomes `*.spec.ts(x)` with `git mv`.
- The plans and specs in `ai/superpowers/` stay as written (history).

## Tasks

1. `git mv` every test file (68 files); there are no helpers with `.test.` in the name.
2. Update every pattern that names `.test.`: the Vitest `include` of `shared`, `ui`, `web` and `api`
   (unit, e2e, integration), the ESLint test-files glob, the `nest-cli.json` ignore, and the examples
   in `ai/rules/` (`testing.md`, `style.md`, `architecture.md`). The `tsconfig` excludes, lint-staged,
   `ai/map.md` and the README name no test pattern: checked by grep, left as they are. The email
   domain `@auth-integration.test` is a reserved TLD, not a file name: it stays.
3. Verify: the count of tests per package is the same before and after (shared 74, ui 48, web 140,
   api unit and e2e 142, api integration 30), then the checks of `AGENTS.md` and the API integration
   tests on a throwaway Postgres.
