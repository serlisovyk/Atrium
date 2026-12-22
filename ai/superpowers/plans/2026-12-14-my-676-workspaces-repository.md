# Repositories in workspaces

**Goal:** MY-676. Behavior does not change, so there is no spec: responses, error codes and the
order of every transaction (the owner transfer, the one-time invite link) stay as they are.
`apps/api` only.

**Decisions:** `repository-per-model` (the template, built in MY-675), `model-owner-services`,
`transactions-through-run-transaction`, `leaf-access-services`. Playbook:
`ai/skills/api-repository.md`.

## Author's answers (issue)

- The template is the one of MY-675: a repository file holds only its class and queries; the
  `*_SELECT` constants stay in `<module>.constants.ts`, the row, page and input types in
  `<module>.types.ts`.
- `WorkspacesRepository` (`workspaces/workspaces`), `MembershipsRepository` (`workspaces/members`),
  `InvitesRepository` (`workspaces/invites`, one per model, used by `InvitesService` and
  `InviteLinkService`). None is exported from its module.
- `workspaces/access` is a leaf and the second reader of `membership`: it gets its own small
  `WorkspaceAccessRepository` with only its own membership reads. `members` imports `access` for the
  guard, so `MembersService` from `access` would be a cycle, and `MembershipsRepository` is not
  exported. This is an explicit exception, written in the repository decision record and in the
  playbook.
- Methods are named by meaning, no generic CRUD. Services keep the checks, the errors, the dates and
  the mapping, and open `this.prisma.runTransaction`. The conditional `update` / `updateMany` of
  one-time invite links and the two writes of the owner transfer move unchanged, in the same order.
- No unit test of a repository: the integration tests on PostgreSQL cover the queries.

## Choices made in this plan

- **Types:** `members.types.ts` and `invites.types.ts` get the input and page shapes the
  repositories need; selects stay where they are (`WORKSPACE_SELECT` in `access`).
- **`toActiveInviteWhere`** stays a pure builder in `invites.utils.ts`; the repository passes it the
  `maxUses` field reference of its own model.
- **Test setup:** a spec that builds a service from real providers adds its repository
  (`members.service.spec`, `workspace-access.service.spec`).
- **Docs:** an amendment record for the access exception; the decision index, the playbook, the map
  rows (`models.md`, `folders.md`), the index of the plans.

## Tasks (commits)

1. `docs:` this plan.
2. `refactor:` `WorkspacesRepository`; `WorkspacesService` uses it.
3. `refactor:` `MembershipsRepository`; `MembersService` uses it.
4. `refactor:` `InvitesRepository`; both invite services use it.
5. `refactor:` `WorkspaceAccessRepository`; `WorkspaceAccessService` uses it.
6. `docs:` the amendment record, the playbook, the maps, the indexes.

Every code commit builds, and the unit, e2e and integration tests pass before it.

## Verification

The six checks of `AGENTS.md`, the API integration suite on a throwaway Postgres, and a manual call
of create, rename, transfer and delete a workspace, the members and their roles, the invites and the
join by link (a one-time link used twice, another user's workspace) against a server on its own
port.
