# Invite links

**Goal:** MY-422: create, list and revoke invite links of a workspace. Behavior: the spec of the
same name.

**Decisions:** none new; the isolation rules of `ai/rules/security.md`, the guard of
`2026-12-05-workspace-by-slug.md` and the role matrix of `2026-12-05-workspace-members.md` apply.

## Choices made in this plan

- **Module.** A new `modules/invites` with routes under `workspaces/:slug/invites`, behind
  `@WorkspaceMember(...WORKSPACE_EDITOR_ROLES)`; the workspaces index exports that constant for it.
- **One matrix.** Which role a caller may give is `MANAGEABLE_ROLES`, moved from `modules/members`
  to `@atrium/shared` (a module imports another only through its index, and that would pull the
  whole members module into a pure helper; the web app needs the same matrix to hide what a role
  cannot do). `canInvite` in `invites.utils.ts` and `canRemove` of the members both ask it, so the
  two rules cannot drift.
- **Token.** `generateToken` and `hashToken` move from `modules/sessions` to `shared/utils` (SHA-256
  of 32 random bytes, the approach of the refresh tokens), and the sessions and the invites both use
  them.
- **No web origin.** `env.schema` has no web address and the browser talks to its own origin, so the
  answer carries the token and the web app builds the link. Adding a `WEB_ORIGIN` only for this
  would be a second source of the address that the SPA already knows.
- **Model.** `Invite`: `tokenHash` (unique), workspace, role (the existing `WORKSPACE_ROLE` enum),
  `expiresAt`, `maxUses` (`null` is unlimited), `usedCount`, creator, `revokedAt`, `createdAt`.
  Deleting the workspace or the creator deletes the invites.
- **Active.** One `where` shared by the list and the revoke: `revokedAt` null, `expiresAt` in the
  future, `maxUses` null or `usedCount` below it (a Prisma field reference). A used-up link is not
  active, so joining (a later task) only has to increment `usedCount`.
- **Revoke.** `404` before `403`, as in the members: find in the workspace by id and active, check
  the matrix, then `updateMany` by id, workspace, the role that was read and still active; zero rows
  is `404`.
- **Defaults.** Seven days and one use when the body omits them: the safer link. `maxUses` is `1` or
  `null`, the two presets of the design spec.

## Layout

- `packages/shared/src/invites/`: `inviteSchema`, `createInviteRequestSchema`,
  `createInviteResponseSchema`, `invitesResponseSchema`, `inviteParamsSchema`, `INVITE_EXPIRY_DAYS`,
  `INVITE_DEFAULT_EXPIRY_DAYS`.
- `apps/api/src/modules/invites/`: controller, service, module, dto, swagger, utils, constants,
  types; `prisma/models/invite.prisma` and its migration.
- Tests: `tests/unit/token.utils.spec.ts`, `tests/unit/invites.utils.spec.ts`,
  `tests/e2e/invites.e2e.spec.ts` (roles, defaults, status codes, on a stubbed database),
  `tests/integration/invites.integration.spec.ts` (the hash is stored, not the token; active filter;
  a second workspace gets `404`).

## Tasks

Commits on `my-422-invite-links`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Token utils.** Moved to `shared/utils` (`refactor:`). Test first: the moved unit test.
3. **Contract.** The shared schemas (`feat:`). Test first: the schemas.
4. **Matrix.** `MANAGEABLE_ROLES` moved to `@atrium/shared` (`refactor:`). Test first: its spec.
5. **Invites.** The model and migration, the module, the three routes, OpenAPI (`feat:`). Test
   first: unit, e2e and integration.
6. **Docs.** `ai/map.md`, `ai/rules/security.md`, `README.md` (`docs:`).

## Verification

The checks of `AGENTS.md` and `test:integration`. By hand on port 3422, Postgres `atrium-pg-my-422`:
an owner, an admin, a member and a guest, plus a stranger; every route as each role, an admin asking
for `admin`, the defaults, bad days, bad uses, `owner` as role, a bad uuid, a foreign invite id, no
token, a revoked link and an expired one (set in the database) gone from the list.
