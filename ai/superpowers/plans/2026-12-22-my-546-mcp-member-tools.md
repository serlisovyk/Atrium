# Plan: MCP tools of members and invites

Spec: `../specs/2026-12-22-my-546-mcp-member-tools.md`. Decisions in force: `mcp-endpoint`,
`personal-access-tokens`, `leaf-access-services`; the pattern is the project and guest tools
(`tracker/projects`), the playbook `ai/skills/api-endpoint.md`, step 11.

## Changes

In `modules/workspaces/members` and `modules/workspaces/invites`, in each:

- `<name>.tools.ts`: one decorator function per tool, with the scope and the hint.
- `<name>.mcp.ts`: a provider of the module, methods and service calls.
- `<name>.schema.ts`: the tool inputs from the schemas of `@atrium/shared` with `.describe()`; their
  types in `<name>.types.ts`.

## Open points, decided here

- **Access.** `WorkspaceAccessService.resolveMember` with the roles of the REST route: none for the
  members, `WORKSPACE_EDITOR_ROLES` for the invites. The role rules stay in the services.
- **Member by email** through `WorkspaceAccessService.findMemberIdByEmail`.
- **Leaving.** `MembersService.removeMember` turns a removal of oneself into `leave`, so
  `remove-member` refuses the caller's own id with `403` before calling it. A change of one's own
  role is already refused by the role rules.
- **The invite link.** The web app builds it as `<origin>/invite/<token>` (`buildInviteLink`). The
  API builds the same path on `WEB_URL`, as it does for the password reset link: `toInviteUrl` in
  `invites.utils.ts`. The tool answers `{ invite, link }`.

## Steps (commits)

1. `docs:` this plan and the spec.
2. `feat:` the member tools with their tests first.
3. `feat:` the invite tools with their tests first.
4. `docs:` `apps/api/README.md` (the tools), the map of the API.

## Verification

`pnpm verify`; `test:integration:affected` on my own database (Postgres 15546, Redis 16546); by hand
with `@modelcontextprotocol/client` over HTTP against my own server (`PORT=3546`): every tool and
its errors, no token `401`, no scope `403`; the server log holds no invite token.
