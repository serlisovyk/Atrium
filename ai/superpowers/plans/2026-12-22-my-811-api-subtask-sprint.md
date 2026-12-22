# Plan: a subtask cannot leave the sprint without its parent

Spec: `../specs/2026-12-22-my-811-api-subtask-sprint.md`. Decision in force:
`sprints-inside-the-project`.

## Choices

- `TasksRelationsService.assertSprint` looks at the parent before it looks at `null`; only
  `undefined` means "not sent". `create` passes its defaulted `null` as `undefined`.
- One method of `TaskCascadeService` moves a list of tasks to a sprint and writes their events: the
  subtasks of a changed parent, the tasks of a completed sprint and a restored subtask use it.
- Restore reads the parent's sprint with the access row of the trashed task.
- The web app sends `sprintId` only for a top-level task (the field and the backlog menu): no
  change.

## Steps

1. Test first, then `assertSprint`, the OpenAPI description and the `update-task` description.
2. Test first, then restore of a subtask.
3. Test first, then completing a sprint.
4. Docs: the maps only if they describe the behavior.

## Verification

`pnpm verify`, `test:integration:affected`, the `PATCH` cases with curl and `update-task` through
the MCP client on a throwaway server.
