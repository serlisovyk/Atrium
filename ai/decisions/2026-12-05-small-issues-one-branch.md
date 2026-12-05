# Small issues, one branch each

Date: 2026-12-05 · Status: accepted

## Context

The account-and-workspaces phase was planned as one Linear issue per slice. One slice issue held a
plan of seven tasks, and each task became its own branch stacked on the one below. Review fixes had
to be rebased up the stack, and the issue in Linear said nothing about what was in review.

## Decision

- A Linear milestone is a stage of work that ends shown, numbered in the order of work.
- Inside it, flat issues: one issue is one focused change (one API module's endpoints, one screen,
  one set of UI components, one process change), titled with its area (`API:`, `Веб:`, `UI:`,
  `Playwright:`, `Процесс:`).
- One issue is one branch `my-<n>-<slug>` off `main` and one worktree; the tasks of its plan are
  commits on that branch.
- "Blocked by" links real dependencies; a dependent issue starts after its blocker is merged.

## Consequences

- Linear shows what is in progress and in review at the size the author reviews.
- More issues per phase, and more «Порядок» sections to keep true.
- Rejected: a slice issue split into stacked branches (rebases up the stack, review hidden from
  Linear); a parent issue with sub-issues (two levels to keep in step, the parent says nothing a
  milestone does not).
