# A hand-written planner algorithm

Date: 2026-12-04 · Status: accepted (not implemented)

## Context

The personal planner places a user's tasks from all their workspaces into free slots of a calendar.
The thesis guidelines ask for mathematical methods with formulas, and the auto-scheduling algorithm
is the primary mathematical part of the work.

## Decision

- The scheduling algorithm is written by hand, without solver libraries.
- It is a pure function with its own tests; the design spec proposes a package of its own for it,
  `packages/planner`.
- Its working shape, to be confirmed in the plan of the planner phase: free time in 15-minute steps;
  tasks ordered by a weighted score and placed greedily into the earliest fitting slots, long ones
  split into chunks of at least 30 minutes; then a local search over swaps and shifts that lowers
  weighted lateness, splitting and context switches.
- Recalculation never moves pinned, done or currently running blocks; only the remainder of a task
  is rescheduled.

## Consequences

- The algorithm can be described with formulas and compared with the greedy-only baseline on test
  sets.
- The weights of the objective are tuned along the way and fixed in tests.
- The algorithm is test-first like the rest of the logic (`ai/rules/testing.md`).
- Rejected: a constraint or optimization solver library (the algorithm itself is what the thesis
  presents; a call into a library is not a method of the author's own).
