# Tests are committed with their code

Date: 2026-12-05 · Status: accepted

## Context

The hardest parts of the product are logic that fails quietly: the scheduling algorithm, the link
parser, fractional indexes, access checks. Tests written after the code tend to describe what the
code does, not what it should do. A few flows cannot be proven without a real browser. The earlier
record asked for a red `test:` commit before every change; the author finds commits that only add a
failing test noise in the history.

## Decision

- Vitest in every package; tests import from `'vitest'`, no globals.
- Work is test-driven: the test is written first and seen failing for the right reason, then the code
  that passes it, then the refactor with the tests green. The test is committed together with its
  code (`feat:` / `fix:`), never as a separate `test:` commit. A bug fix starts with a test that
  reproduces the bug.
- API integration tests run against PostgreSQL in Docker and stay out of `pnpm test`, which needs no
  database.
- Playwright covers only the flows unit tests cannot: login, moving a card on the board,
  auto-scheduling, collaborative editing in two tabs.
- Rules of what and how to test: `ai/rules/testing.md`.

## Consequences

- Test-first is checked in review by running the new test against the parent commit, where it fails.
- A change without a test that fails without it is not done (`ai/rules/definition-of-done.md`).
- The planner's objective weights are tuned along the way and then fixed in tests.
- Every commit is green: the hook and the checks run on a state that builds and passes.
- Rejected: the red `test:` commit (a history of red-only commits is noise; the review check above
  proves the same thing).
- Rejected: a broad end-to-end suite (the browser is kept for the few flows unit tests cannot cover;
  whatever a unit or a component test can prove is proven there). Another scenario needs the
  author's explicit yes.
- Rejected: tests written after the code.
