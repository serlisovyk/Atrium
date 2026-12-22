# Plan: MCP tools of labels and sprints, labels and a sprint of a task

Spec: `../specs/2026-12-22-my-810-mcp-labels-sprints.md`. Decisions in force: `mcp-endpoint`,
`task-labels`, `sprints-inside-the-project`; the model is the status and the task tools.

## Where the code lives

- `modules/tracker/labels/`: `labels.mcp.ts`, `labels.tools.ts`; `LabelsService.findIdsByNames` over
  one `LabelsRepository.selectByNameKeys`.
- `modules/tracker/sprints/`: `sprints.mcp.ts`, `sprints.tools.ts`;
  `SprintsLookupService.findAssignableByName`, a service of its own: `SprintsService` is near its
  limit.
- `modules/tracker/tasks/`: `sprint` and `labels` in the schemas and the methods of `create-task`
  and `update-task`; the descriptions of the task tools.
- `shared/utils`: `filterByName` moves there from the statuses, which compare names the same way.

## Choices

- **The tools resolve names, the services stay id-based**: the role, then `findForWrite`, then the
  names, then the service method of the route. The rules of a sprint and of labels stay those of
  REST (subtask, switched off, finished, forbidden role).
- **`active` is always the running sprint**, in any letter case, as the `sprint` filter of
  `list-tasks`. A sprint really named so is not reachable by its name; while it runs `active` means
  it anyway, and a planned one is renamed.
- **Only planned and running sprints match a name**: REST lets no task into a finished one. A name
  that only finished sprints have is its own error, not "no such sprint".
- **A list of labels replaces**, as in REST; names are unique per project, so one query by name keys
  and no ambiguity.
- **No paging of the new lists**: a project has at most 100 labels and 200 sprints.

## Steps (commits)

1. `docs:` this plan and the spec.
2. `refactor:` `filterByName` into `shared/utils`.
3. `feat:` `list-labels` and `list-sprints`, their tests first.
4. `feat:` labels and a sprint of `create-task` and `update-task`, their tests first.
5. `docs:` the tools in `apps/api/README.md`, the map of the tracker.

## Verification

`pnpm verify`; `test:integration:affected` on my own containers (`atrium-pg-my-810`, 15810;
`atrium-redis-my-810`, 16810; `atrium-storage-my-810`, 17810); the four tools by hand with
`@modelcontextprotocol/client` against my own server (`PORT=3810`), errors included, and "create a
bug with the label UI in the current sprint" as a sequence of calls.
