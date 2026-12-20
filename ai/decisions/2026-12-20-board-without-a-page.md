# The board has no page and no cap

Date: 2026-12-20 · Status: accepted

## Context

`ai/rules/database.md` (Queries) wants every list paginated with a maximum page size, or capped on
write with a named constant. The board (`GET …/tasks/board`, `TasksRepository.selectOnBoard`)
returns the open tasks of one project, plus the ones closed within the board window, whole. MY-790
had to give it a bound or a reason.

## Decision

- The board is the exception: no `page`, no `pageSize`, no write limit on the tasks of a project.
- The list is already bounded by its scope: one project, the open tasks and the recently closed
  ones, optionally one sprint. A column needs every task of its status to draw its cards and to
  place a dragged card between neighbours by rank; a page would hide cards and break the drop
  position.
- A project's task count is the product's own scale (a team's backlog), not a shared set like
  labels, so a cap would refuse real work.
- The other lists of the same task are bounded: projects and members of a workspace by
  `PROJECTS_PER_WORKSPACE_MAX` and `WORKSPACE_MEMBERS_MAX` (`PROJECTS_LIMIT`,
  `WORKSPACE_MEMBERS_LIMIT`).

## Consequences

- A new unbounded list does not get this reason by analogy: it needs a page, a cap or a record of
  its own.
- Rejected: a cursor or `pageSize` on the board with the web walking every page: the same rows and
  more requests, and a column that is half loaded while the pages arrive. Rejected: a cap on tasks
  per project: it would block work to protect one response.
- If a project ever outgrows the response, the fix is a per-column window with its own count, a new
  record.
