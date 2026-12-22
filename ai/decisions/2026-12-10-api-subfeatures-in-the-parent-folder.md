# The parts of a feature of the API live in sub-folders of the feature

Date: 2026-12-10 · Status: accepted

## Context

`api-layout-after-swoosh` keeps `apps/api/src/modules/` flat: a folder per feature. The folder grew
to 20 entries, some of them not features but parts of `tasks` and `projects`: `task-comments`,
`task-feed`, `task-history`, the board controller and the project guests, which lay loose in
`projects/`. The same message `TASK_NOT_FOUND_MESSAGE` was declared three times, once per folder
that looked up a task.

## Decision

- A part of a feature with routes or providers of its own is a sub-feature: a folder inside the
  feature (`tasks/comments`, `tasks/feed`, `tasks/history`, `tasks/board`, `projects/guests`) with
  its own `index.ts`. Inside it the files stay flat with their names unchanged; the rest of
  `api-layout-after-swoosh` stands: no role folders, no unit folders.
- A Nest module does not change with the folder: `TaskCommentsModule`, `TaskFeedModule` and
  `TaskHistoryModule` stay separate modules. The project guests have no module of their own: their
  controller and service stay in `ProjectsModule`, and the board controller in `TasksModule`, so the
  module graph and the order of the routes in the OpenAPI document do not change.
- The index of a feature does not re-export its sub-features. `members`, `projects` and `statuses`
  import `TaskHistoryModule` from `@modules/tasks/history`; through `@modules/tasks` they would form
  a cycle with `tasks`, which imports `projects`.
- A sub-feature imports the files of its feature relatively (`../tasks.constants`): it belongs to
  the feature, and the feature's index would be a file cycle at runtime. The feature imports a
  sub-feature by its index.
- The tests mirror the nesting: a sub-feature with several test files gets a folder under its
  feature's (`tests/e2e/tasks/comments/`), one with a single file a file named after it
  (`tests/integration/tasks/feed.integration.spec.ts`).

## Consequences

- A constant that several sub-features need (`TASK_NOT_FOUND_MESSAGE`) lives once, in the feature's
  constants.
- The domain groups (`identity`, `workspaces`, `tracker`) are a later, separate change.
- Rejected: one Nest module per feature with the sub-features as providers (it merges modules that
  are imported separately); a Nest module for the guests (a change to the module graph for a pure
  move).
