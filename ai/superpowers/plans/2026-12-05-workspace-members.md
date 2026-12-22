# Workspace members

**Goal:** MY-416: list the members of a workspace, change a role, remove a member, leave. Behavior:
the spec of the same name.

**Decisions:** none new; the isolation rules of `ai/rules/security.md` and the guard of
`2026-12-05-workspace-by-slug.md` apply.

## Choices made in this plan

- **Module.** A new `modules/members`, not more of `workspaces`: it has its own service and routes
  (`workspaces/:slug/members`) and will grow with invitations' neighbours. It uses `WorkspaceMember`
  and `CurrentWorkspace` from the index of `modules/workspaces`, which exports them for this.
- **The matrix is a pure function.** `canChangeRole(actor, target, role)` and
  `canRemove(actor, target)` in `members.utils.ts`, tested over every actor, target and role in
  `tests/unit/`; the service only asks them. Leaving is not in the matrix: it is the self case of
  the service.
- **Routes.** All use `@WorkspaceMember()` (every role): the matrix, not the route, decides, because
  a member may still leave. `DELETE members/me` is declared before `DELETE members/:userId`, and
  `me` is resolved to the id of the caller, so both paths run one code path.
- **404 before 403.** The service loads the target by `workspaceId` of the guard's context and
  `userId`; none is `404`, so another workspace's member is never revealed. Then the matrix: `403`.
- **Owner leaving.** `409` with a new code `OWNER_CANNOT_LEAVE`, not `403`: the caller's role is not
  what is wrong, the workspace's state is, and the web app shows its own message for the code. The
  code is added in `ERROR_CODE` first.
- **Writes.** `updateMany` and `deleteMany` filter by user, workspace **and the role that was
  read**, so a concurrent change of the target cannot slip past the matrix: zero rows is `404`. The
  owner invariant needs no more: no code path writes `owner`.
- **Params.** `:userId` is `z.uuid()` in the shared `memberParamsSchema`; a malformed one is `400`
  through the global pipe, like any input that fails its schema. The slug stays in the guard.
- **Body.** `updateMemberRequestSchema` with `memberRoleSchema` (`admin`, `member`, `guest`):
  `owner` fails validation.
- **List.** One query with `orderBy` role (the enum is declared owner, admin, member, guest, so the
  database sorts it so), then `createdAt`, then user id for a stable order. No pagination (a
  non-goal).

## Layout

- `packages/shared/src/workspaces/`: `memberSchema`, `membersResponseSchema`,
  `memberResponseSchema`, `updateMemberRequestSchema`, `memberParamsSchema`, `memberRoleSchema`;
  `OWNER_CANNOT_LEAVE` in `errors`.
- `apps/api/src/modules/members/`: controller, service, module, dto, swagger, utils, constants,
  types.
- Tests: `tests/unit/members.utils.spec.ts` (the matrix), `tests/e2e/members.e2e.spec.ts` (routes,
  status codes, `me` before `:userId`, on a stubbed database),
  `tests/integration/members.integration.spec.ts` (a second workspace's users get `404`, nothing
  changed, the owner stays, the sort order).

## Tasks

Commits on `my-416-members`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Contract.** The shared schemas and `OWNER_CANNOT_LEAVE` (`feat:`). Test first: the schemas.
3. **Matrix.** `canChangeRole` and `canRemove` (`feat:`). Test first: the unit test over the matrix.
4. **Routes.** The module, the four routes, OpenAPI (`feat:`). Test first: e2e and integration.
5. **Docs.** `ai/rules/api.md` (the code), `ai/map.md`, `README.md` if it lists endpoints (`docs:`).

## Verification

The checks of `AGENTS.md` and `test:integration`. By hand on port 3416, Postgres `atrium-pg-my-416`:
an owner, an admin, a member and a guest, plus a stranger; every route as each role, the matrix
cells, `me` as owner (409) and as member (204), a bad uuid, a foreign user id, a bad role, `owner`
as role, no token.
