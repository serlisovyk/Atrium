# The agent walks the self-review, and `main` is checked once per merge batch

Date: 2026-12-20 · Status: accepted

## Context

A batch of three tasks took as long as the one before it though the agents waited less on checks:
every task had a second round of fixes for things already written in `ai/rules` and
`ai/skills/self-review.md` (names, casts, `return undefined`, the layout of commits), because the
task template left the line-by-line read to the orchestrator and the agent never walked the list.
The merges also ran one by one, each with its own `pnpm verify:full` and API integration suite (5 to
7 minutes each) although the author approved the branches together.

## Decision

- Before the report the agent walks `ai/skills/self-review.md` over `git diff main...HEAD` and
  `git log --stat main..HEAD` and folds each hit into its commit; the report has a line
  «Самопроверка: что нашёл и исправил».
- The orchestrator's line-by-line read of a batch stays the gate. The agent's pass is a first
  filter, not a replacement: the orchestrator does not lean on it.
- When the author approves several branches at once they are rebased and fast-forwarded one by one,
  and `pnpm verify:full` and the integration suite run once on the resulting `main`, before the
  push. A failure is traced to its branch (the packages of the failing test, or the intermediate
  commit) and fixed in that branch before the push. One approved branch is merged and checked as
  before.
- A flaky test that is green on a rerun: only the failed package is rerun, and the tracker comment
  names it.

## Consequences

- This narrows `full-chain-once-one-review` (one review by whoever hands the branch over; a check of
  `main` after each fast-forward) and `verify-lints-and-tests-the-change` (the check of `main` after
  each merge). What stays in force: the full chain runs once per hand-over on the branch,
  `pnpm verify` of a branch lints and tests only its change, and `verify:full` on `main` always runs
  before a push, also when the rebase brought no new commits.
- A break caused by the combination of two branches shows once, on the final `main`, and costs one
  more round for that case; the pushed `main` was never red.
- Rejected: dropping the orchestrator's read (it catches what the list does not, and the agent
  grades its own work); one check per branch even in a batch (the same tree is checked as many times
  as there are branches).
