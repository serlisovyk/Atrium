# Project guests

**Goal:** MY-493: the `project_guests` table, guest visibility in the projects list and open, and
the three endpoints under `/api/v1/workspaces/:slug/projects/:key/guests`. Behavior: the spec of the
same name.

**Decisions:** none new; follows `zod-schemas-in-shared-package`, `prisma-orm`,
`api-layout-after-swoosh` and `audit-event-details`.

## Author's answers (issue, 2026-12-07)

- Paths: `GET`, `POST .../projects/:key/guests` and `DELETE .../projects/:key/guests/:userId`; owner
  and admin only.
- Only a member with the role `guest` can be added; otherwise `422` `NOT_A_GUEST`.
- The table holds the project and the guest's membership, cascading on a project delete and on a
  member leaving or being removed.
- A guest sees in the list and opens only their projects; any other is `404`.
- Promoting a guest deletes their guest rows; demoting a member to guest starts them with none.
- Guests are managed in an archived project too: no archive check.
- Audit events in the existing snake_case style: `project_guest_added`, `project_guest_removed`.
- Out of scope: the assignees of tasks (phase 3).

## Choices made in this plan

- **Table.** `project_guests`: `id`, `project_id`, `membership_id`, `created_at`; unique
  `(project_id, membership_id)`, an index on `membership_id`, both foreign keys `ON DELETE CASCADE`.
  The role is not checked by the database: the service checks it on adding, and a promotion deletes
  the rows.
- **Visibility is one `where`.** `ProjectsService` builds the filter once (`workspaceId`, plus
  `guests: { some: { membership: { userId } } }` for a guest) and `list` and `open` use it; the
  empty-list and `404` early returns of MY-491 go, with `canSeeAllProjects` and
  `PROJECT_FULL_ACCESS_ROLES`.
- **Own files.** A guests controller, service, dto, swagger and constants inside the `projects`
  module, so the project endpoints of other issues stay apart.
- **A repeated add** is `409` `CONFLICT` (the unique index decides, no check-then-insert); a user
  who is not a member is `404`, a member who is not a guest `422`.
- **Removal is one statement:** `deleteMany` by project and the user's membership in this workspace;
  zero rows is `404`. The audit event is written in the same transaction, as the members module
  does.
- **Audit.** Two new values in the Prisma enum, `AUDIT_EVENT_TYPE` and the migration; `targetId` is
  the guest, `details` `{ projectId, name, key }`. The web icon map and locales are typed, so each
  type gets an icon and a text in `uk` and `en`; nothing else of the web is in this issue.
- **Role changes.** `MembersService.changeRole` and the ownership transfer delete the guest rows of
  a promoted guest in their own transaction.
- **Tests.** The fake Prisma gets a `projectGuest` model, an `id` on memberships and `some` in
  relation filters, to run the e2e tests in memory; the integration tests prove the cascades and the
  role change on PostgreSQL.

## Layout

- `packages/shared/src/projects/`: guest schemas (`projectGuestSchema`,
  `addProjectGuestRequestSchema`, `projectGuestParamsSchema`, `projectGuestResponseSchema`,
  `projectGuestsResponseSchema`) and types; `NOT_A_GUEST`, `PROJECT_GUEST_ADDED`,
  `PROJECT_GUEST_REMOVED`.
- `apps/api/prisma/models/project-guest.prisma`, relations in `project.prisma` and
  `membership.prisma`, the enum values, one migration `create_project_guests`.
- `apps/api/src/modules/projects/`: the guests files; the filter in `projects.service` and
  `projects.utils`.
- Docs: README (endpoints, error codes, audit events), `ai/map/api.md`, `ai/rules/api.md` (error
  codes), `ai/rules/security.md` (the guest visibility rule).

## Tasks

Commits on `my-493-project-guests`; each one with its tests, the whole suite green.

1. `docs:` this spec and plan.
2. `feat:` the shared contract with its unit tests, the web icons and texts.
3. `feat:` the model, migration, the visibility filter of the list and open, the guest routes and
   the role-change cleanup, with e2e and integration tests.
4. `docs:` README, maps and rules.

## Verification

The six checks of `AGENTS.md`; integration tests on my own container (`atrium-pg-my-493`, port
55630); a manual curl pass on port 3630: add, list, remove, `422` for a member, `409` for a repeat,
`404` for a non-member and a foreign workspace, `400`, `401`, `403`; a guest sees `Site` and not
`Diploma`, `404` after removal, after leaving, after promotion (and the rows are gone).
