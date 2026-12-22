# Workspace by slug

**Goal:** MY-415: the membership guard, `GET` and `PATCH /api/v1/workspaces/:slug`, the last opened
workspace on `User`. Behavior: the spec of the same name.

**Decisions:** none new; `workspace-slugs` (a taken chosen slug is `409` `SLUG_TAKEN`) and the
isolation rules of `ai/rules/security.md` apply. The pattern of the guard goes into
`ai/rules/security.md`.

## Choices made in this plan

- **Guard.** `WorkspaceMemberGuard` in `modules/workspaces`, applied by the
  `WorkspaceMember(...roles)` decorator (the guard and the allowed roles in one), which its index
  exports with the `CurrentWorkspace` parameter decorator. It reads `:slug`, queries the membership
  by `userId` **and** the slug in one statement, puts the workspace row and the role on the request
  and checks the roles of the route. It needs only `PrismaService` and `Reflector`, both global, so
  another module uses `@WorkspaceMember()` with no module import. A missing or malformed slug is
  `404` too.
- **403 vs 404.** No membership is `404`. A member whose role is not allowed is `403` `FORBIDDEN`:
  they can see the workspace, so `403` reveals nothing and tells the web app why the action is
  refused. `FORBIDDEN` is a new `ERROR_CODE`, the default of `403`.
- **Roles.** No helper exists. `@WorkspaceMember(OWNER, ADMIN)` on `PATCH` lists the allowed roles;
  `@WorkspaceMember()` allows every role. No role order is invented.
- **Update.** The update filters by the workspace id the guard resolved from the caller's own
  membership, never by an id from the client. A taken slug is the unique constraint
  (`isUniqueConstraintError`) mapped to the same `409` as on create; the slug conflict exception is
  shared in the service.
- **Last opened.** `User.lastWorkspaceId`, nullable, a foreign key to `Workspace` with
  `onDelete: SetNull` and an index (a deleted workspace must not break the user, and the delete must
  not scan `users`). A successful `GET` writes it with one `user.update`. Not written by `PATCH`.
- **Exposed.** One field on an existing response, because MY-419 needs it after login:
  `lastWorkspaceSlug` on the list. It is found in the caller's own memberships, so a workspace the
  caller left never leaks.
- **Shared.** `workspaceNameSchema` is extracted from the create schema and reused;
  `updateWorkspaceRequestSchema` (both fields optional, at least one), `workspaceParamsSchema`,
  `lastWorkspaceSlug` on `workspacesResponseSchema`.

## Layout

- `packages/shared/src/workspaces/`: the schemas above; `FORBIDDEN` in `errors/constants`.
- `apps/api/prisma/models/user.prisma`, `workspace.prisma` (the back relation), one migration.
- `apps/api/src/modules/workspaces/`: `workspace-member.guard.ts`, `workspace-roles.decorator.ts`,
  `current-workspace.decorator.ts`; the routes in the controller, `open` and `update` in the
  service.
- `common/errors`: `403` to `FORBIDDEN`.
- Tests: `tests/e2e/workspace-member.e2e.spec.ts` (guard and roles on a stubbed database, including
  a route without a slug), `tests/e2e/workspaces.e2e.spec.ts` (updated list),
  `tests/integration/ workspace-member.integration.spec.ts` (a second user gets `404` on `GET` and
  `PATCH`, nothing changed; member `403`; last opened stored and cleared on delete).

## Tasks

Commits on `my-415-workspace-by-slug`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Contract.** The shared schemas and `FORBIDDEN`, the status map entry (`feat:`). Test first: the
   schemas and `toErrorCode(403)`.
3. **Guard, open and rename.** The migration, the guard and its decorators, `GET` and `PATCH`, the
   list's `lastWorkspaceSlug`, OpenAPI (`feat:`). Test first: the e2e and integration tests above.
4. **Docs.** `ai/rules/security.md` (the guard, `403`), `ai/rules/api.md` (`FORBIDDEN`),
   `ai/map.md`, `README.md` if it lists endpoints (`docs:`).

## Verification

The checks of `AGENTS.md` and `test:integration`. By hand on port 3415, Postgres `atrium-pg-my-415`:
two users; `GET` and `PATCH` as owner, as a member, as a stranger and for a missing slug; a taken
slug, the own slug, an empty body, a bad slug, no token; the list's `lastWorkspaceSlug` after a
`GET`.
