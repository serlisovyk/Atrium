# Plan: MCP tools of workspaces

Spec: `../specs/2026-12-22-my-545-mcp-workspace-tools.md`. Decisions in force: `mcp-endpoint`,
`personal-access-tokens`, `leaf-access-services`, `audit-event-details`; the pattern is the account
tools (`identity/account`), the playbook `ai/skills/api-endpoint.md`, step 11.

## Changes

In `modules/workspaces/workspaces`:

- `workspaces.tools.ts`: one decorator function per tool, with the scope and the hint.
- `workspaces.mcp.ts`: `WorkspacesMcp`, a provider of `WorkspacesModule`, methods and service calls.
- `workspaces.schema.ts`: the tool inputs, built from the schemas of `@atrium/shared` with
  `.describe()` for the model; their types in `workspaces.types.ts`.
- `workspaces.service.ts`: `get(context)` answers a workspace without writing; `open` uses it.

In `common/errors`: `AllExceptionsFilter` is global, so Nest runs it for an MCP call too, where it
replied over HTTP and crashed: every `HttpException` of a tool read as `Internal server error`. It
rethrows for a host that is not HTTP, so the library answers with the message, and still logs what
is not an `HttpException`.

## Open points, decided here

- **Access.** `WorkspaceAccessService.resolveMember` (what the task calls
  `WorkspacesService.resolveMember`) with the roles of the REST route: any role, and
  `WORKSPACE_EDITOR_ROLES` for the update. The audit keeps its check in `listAudit`, so the tool
  passes no roles there.
- **`get-workspace` does not call `open`.** `open` stores the last workspace; a tool with
  `readOnlyHint` must not change which workspace the person sees next.
- **Two slugs of an update.** The current one is `slug`, the new one `changes.slug`: the shared
  update schema is reused whole, with its "at least one field" rule, and no field is renamed.
- **No `actorId` in the audit tool**: a tool takes no uuid. The audit query schema carries a
  refinement, which forbids `omit` on it, so `packages/shared` builds a second query without
  `actorId` from the same object and the same date order rule.

## Steps (commits)

1. `docs:` this plan and the spec.
2. `fix:` the exception filter, with its test on `get-my-account` first.
3. `feat:` the reading tools (`list-my-workspaces`, `get-workspace`, `get-workspace-audit`) with
   their tests first: every tool, a foreign slug, the roles of the audit, a missing scope.
4. `feat:` `create-workspace` and `update-workspace` the same way: a taken slug, a low role, an
   empty change, a missing scope.
5. `docs:` `apps/api/README.md` (the tools), the map of the API, the errors rule.

## Verification

`pnpm verify`; `test:integration:affected` on my own database (Postgres 15545, Redis 16545); by hand
with `@modelcontextprotocol/client` over HTTP against my own server (`PORT=3545`): every tool, no
token `401`, no scope `403`, a foreign slug, a low role.
