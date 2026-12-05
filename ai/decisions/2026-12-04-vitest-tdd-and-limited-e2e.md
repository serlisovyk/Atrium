# Vitest, TDD and a limited end-to-end suite

Date: 2026-12-04 · Status: superseded by 2026-12-05-tests-commit-with-code.md

## Context

The hardest parts of the product are logic that fails quietly: the scheduling algorithm, the link
parser, fractional indexes, access checks. Tests written after the code tend to describe what the
code does, not what it should do. A few flows cannot be proven without a real browser.

## Decision

- Vitest in every package; tests import from `'vitest'`, no globals.
- Work is test-driven: a failing test first, committed on its own as `test:`, then the code that
  passes it (`feat:` / `fix:`), then the refactor with the tests green. A bug fix starts with a test
  that reproduces the bug.
- API integration tests run against PostgreSQL in Docker and stay out of `pnpm test`, which needs no
  database.
- Playwright covers only the flows unit tests cannot: login, moving a card on the board,
  auto-scheduling, collaborative editing in two tabs.
- Rules of what and how to test: `ai/rules/testing.md`.

## Consequences

- The history of every feature shows its test failing before the code.
- A change without a test that fails without it is not done (`ai/rules/definition-of-done.md`).
- The planner's objective weights are tuned along the way and then fixed in tests.
- Rejected: a broad end-to-end suite (the browser is kept for the few flows unit tests cannot cover;
  whatever a unit or a component test can prove is proven there). Another scenario needs the
  author's explicit yes.
- Rejected: tests written after the code.
