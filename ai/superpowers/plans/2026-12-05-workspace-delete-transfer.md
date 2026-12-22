# Workspace delete and transfer

**Goal:** MY-417: the owner deletes the workspace, confirmed by its name, or gives it to another
member. Behavior: the spec of the same name.

**Decisions:** none new; the isolation rules of `ai/rules/security.md` and the guard of
`2026-12-05-workspace-by-slug.md` apply.

## Choices made in this plan

- **Where.** Both routes are about the workspace itself, not about its members, so they live in
  `modules/workspaces` (`WorkspacesController` and `WorkspacesService`), behind
  `@WorkspaceMember(WORKSPACE_ROLE.OWNER)`. The guard answers `404` for a stranger and `403` for a
  non-owner before the body is read.
- **Shared member message.** `MEMBER_NOT_FOUND_MESSAGE` moves from `members` to `workspaces`
  constants and is exported by its index, as `WORKSPACE_FORBIDDEN_MESSAGE` already is: `members`
  imports from `workspaces`, never the reverse, and the transfer needs the same message.
- **Delete.** The name is checked by a pure comparison in the service, not by the schema: the schema
  only says the body has a `name`. A mismatch is `BadRequestException` with `details`
  `{ name: INVALID }`. `workspace.delete` by id cascades the memberships; `lastWorkspaceId` of users
  is set to null by the relation. No soft delete (a non-goal).
- **Transfer.** One `$transaction`: promote the target with `updateMany` filtered by workspace, user
  and `role: { not: owner }` (zero rows is `404`, so nothing is revealed about other workspaces),
  then demote the caller with `updateMany` filtered by workspace, caller and `role: owner` (zero
  rows means a concurrent change took ownership away: `403`, and the whole transaction rolls back).
  Transferring to oneself is `400` before the transaction.
- **Contract.** `deleteWorkspaceRequestSchema` (`{ name }`, `workspaceNameSchema`) and
  `transferWorkspaceRequestSchema` (`{ userId }` uuid) in `packages/shared`; the transfer answers
  the existing `workspaceResponseSchema`.

## Layout

- `packages/shared/src/workspaces/`: the two request schemas and their types.
- `apps/api/src/modules/workspaces/`: two routes, two service methods, DTOs, Swagger docs, the moved
  constant.
- Tests: `tests/e2e/workspace-delete-transfer.e2e.spec.ts` (routes, status codes, roles, on a
  stubbed database), `tests/integration/workspace-delete-transfer.integration.spec.ts` (real
  database: cascade, foreign workspace gets `404` and keeps its data, exactly one owner after a
  transfer).

## Tasks

Commits on `my-417-workspace-delete-transfer`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Delete.** The schema, the route, OpenAPI (`feat:`). Test first: e2e and integration.
3. **Transfer.** The schema, the route, OpenAPI (`feat:`). Test first: e2e and integration.
4. **Docs.** `README.md` and `ai/map.md` endpoint lists, `ai/rules/api.md` if it lists a code
   (`docs:`).

## Verification

The checks of `AGENTS.md` and `test:integration`. By hand on port 3417, Postgres `atrium-pg-my-417`:
an owner, an admin, a member and a stranger; delete with a wrong, a missing and the right name, as
each role and as a stranger; transfer to a member, a stranger, oneself, a bad uuid; the old owner's
role after, `404` for former members after a delete, no token.
