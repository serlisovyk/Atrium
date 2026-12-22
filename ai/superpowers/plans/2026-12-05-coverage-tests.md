# Coverage Report and Uncovered Branches

**Goal:** MY-447: a `pnpm test:coverage` script for every package, and tests for the branches of
web, shared and ui that no test reaches. No behavior changes, so no spec.

**Decisions:** `vitest-tdd-and-limited-e2e` applies; no new record.

## Findings

- A v8 run on `main` 0e06ff7 gives shared, ui and web about 99% of lines. Most missed branches of
  components are the memo cache checks React Compiler adds: they are not behavior and stay
  uncovered.
- Four missed branches are behavior: `toFieldErrorCode` for an issue code it does not name,
  `useMenuKeyboard` for a key it does not handle, `loadWorkspace` for an API error other than
  `NOT_FOUND`, and the `removeItem` of the theme store's storage.
- The API gaps (races between a check and a write, unknown database errors) wait for the shared API
  test helpers of MY-446 and are MY-448.
- The tests cover code that exists, so they pass at once: each is proven by breaking its branch and
  seeing it fail.

## Layout

- Root: `@vitest/coverage-v8` in the catalog, `test:coverage`
  (`pnpm -r --workspace-concurrency=1 test:coverage`: one package at a time, so the API tests that
  hash passwords do not time out next to the web suite).
- Each package: `@vitest/coverage-v8` next to its `vitest`; shared and ui also take `@types/node` of
  the catalog, otherwise their `vitest` resolves a newer one and `jest-dom` types bind to another
  copy.
- Each package: `test:coverage` (`vitest run --coverage`; the API runs its `unit` project) and a
  `coverage` block in its Vitest config: v8, `src` only, no specs, test helpers, entry files or
  generated code, a text summary and an HTML report in the git-ignored `coverage/`.

## Tasks

Commits on `my-447-coverage-tests`.

1. **Docs.** This plan with its index line (`docs:`).
2. **Script.** The dependency, the scripts and the Vitest configs (`build:`).
3. **Tests.** The four tests, each next to its code (`test:`).
4. **Docs.** `README.md` scripts, `ai/map.md` root scripts, `ai/rules/testing.md` how to read the
   report (`docs:`).
