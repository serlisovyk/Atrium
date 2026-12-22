# Coverage thresholds per package, enforced by `verify:full`

Date: 2026-12-21 · Status: accepted

## Context

Coverage was measured (`test:coverage`) but nothing failed under any number, so a change that
brought code without tests passed green and the coverage crept down. The earlier rule was "no
threshold: a gap is a question of behavior".

## Decision

- Each package (`shared`, `ui`, `api` unit, `web`) has its own threshold for statements, branches,
  functions and lines, set one percentage point below the coverage when it was set, rounded down.
- The thresholds live in the `vitest.config` of the package and are enforced by
  `pnpm test:coverage`, which `pnpm verify:full` and the `check` job of CI run. Plain `pnpm verify`
  skips coverage.
- The API integration tests are not counted: a separate job and a separate database.
- A threshold rises with the coverage and drops only with a reason written in a plan.

## Consequences

- The check of `main` before a push is not softer than CI.
- A gap that is not behavior (the memo cache branches of React Compiler) sits under the one-point
  margin instead of being excluded.
- Rejected: one global threshold (a well-covered package hides a poor one); a coverage service and a
  badge (outside the scope, a dependency for a number); coverage in plain `verify` (a slow run on
  every task for a gate that only matters when many changes land).
