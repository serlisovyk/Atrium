# Plan: MCP tools of statuses

Spec: `../specs/2026-12-22-my-548-mcp-status-tools.md`. Decisions in force: `mcp-endpoint`,
`leaf-access-services`; the model is the project tools.

## Where the code lives

- `modules/tracker/statuses/`: `statuses.mcp.ts`, `statuses.tools.ts`, `statuses.schema.ts`, the
  input types in `statuses.types.ts`; the class is a provider of `StatusesModule`.
- `StatusesService.findByName(projectId, name)` answers the one status of the name or throws: `404`
  for none, `409` for several.
- `modules/tracker/projects/access/`: `projectToolSchema` and `ProjectToolInput` move here from
  `projects/`.

## Choices

- **`findByName` takes the project id**, like `findAll` and `findByIds`, so the task tools (MY-549)
  call it after their own access check. It compares in code over `findAll`: a project holds at most
  50 statuses, and Prisma's insensitive `equals` is `ILIKE`, where `%` and `_` of a name are
  wildcards.
- **The tools resolve names, the services stay id-based**: a write tool calls
  `ProjectAccessService.findForWrite` for the project id, so an archived project is refused before
  any name is looked up, then the same service method as the route.
- **The shared input schema moves to the leaf**: `projects.module` imports `StatusesModule`, so
  statuses cannot import the `projects` index without a runtime cycle.
- **`reorder-status` has no destructive hint**: it rewrites the order, so it is not additive
  (`destructiveHint: false` is for tools that only add or restore), and it loses no data. The same
  as the `update-*` tools.
- **The message of a deletion without a target names `moveTo`**: the model gets only the message,
  `details` are dropped.
- **No "name taken" check in the tools**: names are not unique by the author's decision.

## Steps (commits)

1. `docs:` this plan and the spec.
2. `refactor:` `projectToolSchema` into `projects/access`.
3. `feat:` `list-statuses` and `create-status`, their test first (`tests/e2e/tracker/statuses/`).
4. `feat:` `findByName`, `update-status`, `reorder-status`, `delete-status`, their tests first.
5. `docs:` the tools in `apps/api/README.md`, the map of the tracker.

## Verification

`pnpm verify`; `test:integration:affected` on my own database (`atrium-pg-548`, 15548;
`atrium-redis-548`, 16548); every tool by hand with `@modelcontextprotocol/client` against my own
server (`PORT=3548`): no token `401`, no scope `403`, a foreign workspace, a project hidden from a
guest, a low role, «add a QA column before Done».
