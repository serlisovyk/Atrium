# Statuses with categories, one set per project

Date: 2026-12-07 · Status: accepted

## Context

A task needs a status, and the board columns, the planner and the filters need to know what a status
means. One fixed list suits no team; free names alone tell the planner nothing.

## Decision

- Every project has its own statuses, and each has a fixed category: `backlog`, `unstarted`,
  `started`, `done`, `canceled`. The name, the colour (a palette key of `@atrium/shared`) and the
  position are free; the category is the meaning the planner, the filters and sprints read.
- A new project gets Backlog, To do, In progress, Review, Done, Canceled (Review is `started`), or a
  copy of the statuses of another project of the workspace, an archived one too, through
  `copyStatusesFrom`.
- A project always has at least one open status (`backlog`, `unstarted`, `started`) and one `done`;
  `canceled` counts for neither. A change that would break it is `409` `STATUS_REQUIRED`.
- Position is a fractional rank (`own-fractional-ranks`); a move names the status to go after and
  the server computes the rank, so a client never sends one.
- Owner and admin change statuses; deleting one takes `moveTo`, the status that receives its tasks.

## Consequences

- The planner reads categories, never names, so renaming a column cannot change scheduling.
- Two admins deleting the last two `done` statuses at the same instant could both pass the check:
  the project is repaired by the next write, and no lock is added.
- A reference to a status that is not in the project (`afterId`, `moveTo`, `copyStatusesFrom`) is
  `400`, a status id in the path that is not in it `404`.

## Rejected

- One fixed list for every project: simplest, but a team cannot add "Review" or "QA".
- Free statuses without categories: the planner and filters would have to guess what "Done" means.
- A colour as free hex text: a palette keeps themes legible and the values checkable.
