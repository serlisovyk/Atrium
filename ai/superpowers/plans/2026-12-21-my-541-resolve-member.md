# API: `resolveMember` in `WorkspaceAccessService`

**Goal:** MY-541. `WorkspaceMemberGuard` looks up the member and checks the role itself, so nothing
outside an HTTP route can get a `WorkspaceContext`. The MCP tools of the next milestone take the
workspace slug in their input and need the same lookup with the same answers. No endpoint changes
its behavior.

## Author's answers (2026-12-21), final

- The method is `WorkspaceAccessService.resolveMember(userId, slug, roles = [])`, not a method of
  `WorkspacesService` (`ai/decisions/2026-12-10-leaf-access-services.md`: the guard,
  `@WorkspaceMember` and the global module live in `workspaces/access`; `WorkspacesService` would
  close a cycle through `ProjectsModule`).
- It returns a `WorkspaceContext` or throws `NotFoundException(WORKSPACE_NOT_FOUND_MESSAGE)` (no
  such workspace or not a member) / `ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE)` (a role
  outside a non-empty `roles`).

## Design

- `resolveMember` calls `findContext`, throws the `404` on `null`, then the `403` when `roles` is
  not empty and does not include the member's role. An empty `roles` lets every member in.
- `WorkspaceMemberGuard` keeps what is HTTP: the current user, `workspaceParamsSchema` on
  `request.params` (a malformed slug is the same `404`), the roles of the `@WorkspaceMember`
  metadata, `request.workspace = context`. The lookup and the role check move to the service; the
  guard no longer imports the two messages.
- `findContext` stays a public method of the service (a unit-tested read); the guard stops calling
  it.
- `WorkspaceAccessService` is already exported from `access/index.ts` and its module is global: no
  wiring.

## Steps

1. Unit tests of `resolveMember` in `tests/unit/workspaces/workspace-access.service.spec.ts` (a
   member, a stranger, a member of another workspace, a role not allowed, an empty role list), seen
   failing.
2. `resolveMember` and the guard on it, in one commit with the tests. The existing guard tests stay
   green unedited.
3. Docs: the access row in `ai/map/api/folders/identity-and-workspaces.md`.
4. Checks: integration tests of the guard and a few `@WorkspaceMember` endpoints on own containers;
   the manual API check on port 3113 (member `200`, foreign workspace `404`, low role `403`, no
   token `401`); `pnpm verify`.

## Counts

`@atrium/api` before: see the report; after: five new unit tests, nothing else changes.
