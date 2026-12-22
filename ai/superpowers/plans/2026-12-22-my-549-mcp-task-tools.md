# Plan: MCP tools of tasks

Spec: `../specs/2026-12-22-my-549-mcp-task-tools.md`. Decisions in force: `mcp-endpoint`,
`task-edit-conflict-by-updated-at`, `soft-delete-with-an-explicit-filter`; the model is the status
tools.

## Where the code lives

- `modules/tracker/tasks/`: `tasks.mcp.ts`, `tasks.tools.ts`, `tasks.schema.ts`, the input types in
  `tasks.types.ts`; `board/board.mcp.ts`, `board.tools.ts`, `board.schema.ts`. Both classes are
  providers of `TasksModule`.
- `tasks.utils.ts`: `normalizeTaskKey` and the summary without a description.
- `TasksReadService.findSubtasks` and `TasksRepository.selectSubtasks`, a bounded list.
- `WorkspaceAccessService.resolveMemberIdByEmail`: the id behind an email or `Member not found`, in
  place of the two private copies of the member tools.

## Choices

- **A task reference is the shared `taskKeySchema` after normalizing** case and spaces, then
  `parseTaskKey`: one definition of the form.
- **The tools resolve, the services stay id-based**: the role first (`resolveMember`), then the
  project (`findForWrite` for a write), the names, then the service method of the route.
- **One status and one assignee filter** in `list-tasks`: a list of names would look each up in a
  loop, and `statuses.service` is at its line limit. `category` takes several.
- **No `status` in `update-task`**: `move-task` also puts the card at the end of the column.
- **Bounded answers** (the spec) rather than a new paging of the board: no description in lists, 30
  cards a column, 100 subtasks. The REST answers do not change.
- **`move-task` names neighbours as a reader does**: `after` is the card above (`beforeId` of REST),
  `before` the card below (`afterId`), the same sense as `after` of `reorder-status`. No hint, as
  `reorder-status`.
- **The conflict message says what to do** in both APIs; the web translates by code.

## Steps (commits)

1. `docs:` this plan and the spec.
2. `refactor:` `resolveMemberIdByEmail`.
3. `feat:` `list-tasks`, `get-task`, `get-board`, their tests first.
4. `feat:` `create-task`, `update-task`, their tests first.
5. `feat:` `move-task`, `delete-task`, their tests first.
6. `docs:` the tools in `apps/api/README.md`, the map of the tracker.

## Verification

`pnpm verify`; `test:integration:affected` on my own containers (`atrium-pg-549`, 15549;
`atrium-redis-549`, 16549; `atrium-storage-549`, 17549); every tool by hand with
`@modelcontextprotocol/client` against my own server (`PORT=3549`), errors included; a task created
and moved through MCP seen on an open board (web on 5549).
