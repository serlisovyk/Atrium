# Web: global timeouts for the cold start of the specs

**Goal:** MY-799. MY-798 gave the cold first wait of one spec a named timeout. This task found the
cold start is wider than one wait and settles it once, in the global config of `apps/web`.

## Measurement

A temporary `asyncWrapper` (not committed) timed every `findBy*` and `waitFor` of the full
`pnpm --filter @atrium/web test` (410 files; two other agents on the machine). In a quiet run the cold
wait of the first test of a file took 0.4 to 1.0 s in 12 specs (the showcase route 2.3 s), against the 1 s
default. Under load (56 busy node processes on 28 cores, 450 s instead of 120 s): 61 tests of 26 files
red, 57 by `Test timed out in 5000ms`, 4 by `Unable to find` at a wait.

A named timeout per spec (tried first, 12 specs): the 12 files alone under load went from 17 to 11
red tests; three full runs beside two agents still failed 23, 1 and 3 tests, all but two by the
5 s test timeout. A wait constant cannot give a test more time than the test has.

## Decision (the author, 2026-12-19)

The global config, option "б" simplified: `testTimeout: 15_000` in `vitest.config.ts` and
`configure({ asyncUtilTimeout: 3000 })` in `vitest.setup.ts`, both through a named constant. No spec
takes a timeout of its own. Record: `ai/decisions/2026-12-19-web-test-timeouts-are-global.md`.

## Changes

1. The two constants above.
2. `FEED_LOAD_TIMEOUT` (MY-798) and `LOADING_TIMEOUT` (the showcase spec) removed; the specs are plain
   `findBy*` again.
3. The MY-798 line of `ai/rules/testing/structure-and-mocking.md` rewritten; the decision record and
   its index line; this plan and its line in `plans/README.md`.

## Verification

Red: the numbers above. Green: the full web run 3 times in a row beside MY-797, once under the
56-process load; `pnpm verify` once, last. A config-only change: no browser check.
