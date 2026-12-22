# Process: coverage thresholds

**Goal:** MY-695. Coverage is measured (`test:coverage` in every package) but nothing fails when it
drops: a change that brings code without tests passes green. Each package gets a threshold, and
`pnpm verify:full` (which CI and the check of `main` before every push both run) fails under it. No
spec: the product does not change.

## Measured on `main` (`14b29c987`, `pnpm test:coverage` per package, v8)

| Package              | Statements | Branches | Functions | Lines  |
| -------------------- | ---------- | -------- | --------- | ------ |
| `shared`             | 100%       | 99.21%   | 100%      | 100%   |
| `ui`                 | 91.95%     | 79.95%   | 97.94%    | 97.69% |
| `api` (unit project) | 92.83%     | 88.88%   | 92.78%    | 93.95% |
| `web`                | 98.25%     | 96.16%   | 98.12%    | 99.38% |

## Decisions of the author (2026-12-21), final

1. A threshold per package, each 1 percentage point below the current value, rounded down, for
   lines, branches, functions and statements.
2. Coverage is enforced by `pnpm verify:full`, which CI and the orchestrator on `main` run: the
   check of `main` is not softer than CI. Plain `pnpm verify` stays without coverage.
3. The API integration tests are not part of the threshold.
4. ESLint bans `as` casts (except `as const`) and `@ts-expect-error` repo-wide: already in force in
   `eslint.config.js`, nothing to add here.

## Thresholds set

| Package  | Statements | Branches | Functions | Lines |
| -------- | ---------- | -------- | --------- | ----- |
| `shared` | 99         | 98       | 99        | 99    |
| `ui`     | 90         | 78       | 96        | 96    |
| `api`    | 91         | 87       | 91        | 92    |
| `web`    | 97         | 95       | 97        | 98    |

## Changes

1. **Thresholds.** `coverage.thresholds` in the `vitest.config` of each package. The `include` and
   `exclude` lists stay as they are: they already leave out specs, test helpers, `main.ts`, the
   generated Prisma client and the generated route tree. Add `'src/**/*.d.ts'` to the `exclude` of a
   package that has such a file, if the report counts it. The `text-summary` reporter stays, so the
   report is in the CI log.
2. **`verify:full`.** `buildTestStep` with `full: true` runs `pnpm test:coverage` instead of
   `pnpm test`; the detail says "with coverage thresholds". The root `test:coverage` also runs
   `test:scripts`, as `test` does, so one command covers packages and scripts. `pnpm verify` (the
   changed packages only, or everything on a root config change) stays on `pnpm test`.
3. **CI.** The `check` job runs `pnpm test:coverage` instead of `pnpm test`. A threshold miss fails
   the job and the report is in the log.
4. **Docs.** `ai/rules/testing/structure-and-mocking.md` ("Coverage"): the thresholds; they rise
   when coverage grows and never drop without a reason in a plan; `README.md` (CI and the scripts
   table); `AGENTS.md` "Verification" (`verify:full` runs the coverage). A decision record
   `coverage-thresholds-per-package`: why per package, 1 point below, in `verify:full`.

## Steps

1. This plan and its line in `plans/README.md`, one commit.
2. Test first in `scripts/verify/verify.spec.js`, seen red (a full run uses `pnpm test:coverage`);
   then `verify.utils.js` and the root script: one `feat:` commit with the thresholds and the CI
   step, checked by running `pnpm test:coverage` on each package.
3. One `docs:` commit.
4. Check: `pnpm verify`, `pnpm verify:full`; the gate proved on a throwaway commit that deletes the
   specs of one `packages/shared` folder (`verify:full` red on the threshold); drop it;
   `pnpm verify` green last.
