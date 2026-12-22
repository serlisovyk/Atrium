# Web: the flaky setup of use-task-feed-realtime.spec

**Goal:** MY-798. The first test of `use-task-feed-realtime.spec.tsx` fails in a loaded run:
`openFeed` waits `dialog.findByText('Please add a test')` and gives up after 1 s (the Testing
Library default).

## Cause

No lazy component and no event order is involved: the wait covers the feed request (stubbed
`fetch`), the Query cache update and the first render of the feed, with its markdown, in a cold
worker. Timed in the full web run, the first test of the file needs 0.4 to 0.8 s there
(`renderRoute` 0.15 to 1.1 s before it, `dialog` 0.01 to 0.2 s), against 1 s allowed; on a busy
machine the wait passes the second and fails. Reproduced under load (56 busy node processes on 28
cores, the file alone): 2 of 6 tests red with
`Unable to find an element with the text: Please add a test`, the next two runs green. The full run
is green on a quiet machine most of the time and fails the first test (or another cold one,
`ui-showcase-route.spec.tsx` at its 5 s test timeout) when loaded. So the only cause is the time of
a cold load; the hook and the order of the socket event are right.

## Decision (orchestrator's recommendation, accepted by the author as the answer, 2026-12-19)

The author told the orchestrator to start without a question round, so its recommendation stands as
the answer: a margin for this one wait through a named constant, in the spec. The global
`asyncUtilTimeout`, the vitest isolation and the pool stay as they are. The same wait in other specs
is only named in the report and in one line of `ai/rules/testing/structure-and-mocking.md`, not
rewritten.

## Changes

1. `use-task-feed-realtime.spec.tsx`: `const FEED_LOAD_TIMEOUT = 3_000` (the precedent: the name of
   `LOADING_TIMEOUT` in `ui-showcase-route.spec.tsx`, whose 10 s is longer than the test timeout),
   passed to the one `findByText` in `openFeed`. Why 3 s: the test timeout is the Vitest default 5 s
   and stays, and the render before the wait took up to ~1.1 s; the wait itself took up to ~0.8 s in
   a quiet full run, so 3 s is about four times that and still ends the wait inside the test with
   room left (a 10 s margin would never be used: the test would time out first). The wait still ends
   the moment the feed shows, so a quiet run is as fast as before.
2. `ai/rules/testing/structure-and-mocking.md`: one line, the first wait after `renderRoute` in a
   spec is the cold one and takes a named timeout.
3. This plan and its line in `plans/README.md`.

## Verification

Red: the file alone under load, as above. Green: the same load, the file; the file alone 50 times in
a row; the full `pnpm --filter @atrium/web test` 3 times in a row; the full chain once. A spec-only
change: no browser check.
