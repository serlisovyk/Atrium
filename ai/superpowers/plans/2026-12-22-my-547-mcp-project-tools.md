# Plan: MCP tools of projects and project guests

Spec: `../specs/2026-12-22-my-547-mcp-project-tools.md`. Decisions in force: `mcp-endpoint`,
`leaf-access-services`; the model is the account tools.

## Where the code lives

In `modules/tracker/projects/`:

- `projects.mcp.ts`, `projects.tools.ts`, `projects.schema.ts`, `projects.types.ts`: six tools over
  `ProjectsService` and `ProjectsArchiveService`;
- `guests/project-guests.mcp.ts`, `.tools.ts`, `.schema.ts`: three tools over
  `ProjectGuestsService`;
- both classes are providers of `ProjectsModule`.

In `modules/workspaces/access/`: `WorkspaceAccessService.findMemberIdByEmail(workspaceId, email)`.

## Choices

- **Tool errors** reach the model with the service's message: that fix came with MY-545.
- **Roles.** A tool calls `WorkspaceAccessService.resolveMember` with the roles of its REST route,
  what `@WorkspaceMember` does for a controller; visibility stays in the services.
- **Input names `slug` and `key`**, the REST params, so the schemas are `.pick()` and `.extend()` of
  the shared ones with a description for the model.
- **Results are the REST answers**, as the account tools return them: no second shape to keep.
- **`update-project` keeps the "at least one change" rule** by running `updateProjectRequestSchema`
  in a `refine` of the flat input: `slug` and `key` alone would pass the rule copied by
  `safeExtend`. A nested `changes` object was rejected: harder for a model.
- **Email to user id** is a query of `membership` filtered by the user's email, in the leaf access
  service: `MembersModule` imports `ProjectsModule`, so `MembersService` cannot be asked, and
  `UsersService.findByEmail` would look up accounts outside the workspace. The leaf returns `null`
  (decision `leaf-access-services`), the tool throws `Member not found`. The role is checked first,
  so a low role learns nothing from an email.

## Steps (commits)

1. `docs:` this plan and the spec.
2. `feat:` the project tools, their test first (`tests/e2e/tracker/projects/`).
3. `feat:` the project guest tools and the email lookup, their test first.
4. `docs:` the tools in `apps/api/README.md`, the maps of the API.

## Verification

`pnpm verify`; `test:integration:affected` on my own database (`atrium-pg-547`, 15547;
`atrium-redis-547`, 16547); every tool by hand with `@modelcontextprotocol/client` against my own
server (`PORT=3547`): no token `401`, no scope `403`, a foreign workspace, a project hidden from a
guest, a low role.
