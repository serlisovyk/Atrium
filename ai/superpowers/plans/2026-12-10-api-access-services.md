# Access services of the API

**Goal:** MY-615: the check "who is this person in the workspace and do they see the project" lives
in two leaf services, `WorkspaceAccessService` and `ProjectAccessService`, instead of Prisma calls
in six foreign places and a visibility util in `shared/`. Refactoring only: routes, status codes,
error bodies, the socket protocol and the OpenAPI document do not change, so there is no spec.
Fourth issue of the stage «12. Порядок в API».

**Decisions:** `api-subfeatures-in-the-parent-folder`, `api-domain-groups`,
`nest-decorator-metadata` (an injected class stays a value import), `socket-io-with-redis-adapter`
(the room rules), `api-import-order-by-role` (`pnpm lint:fix`). **Rules:** `security.md` (Isolation,
Real-time, Workspace routes, Roles), `architecture.md` (sub-feature, layers), `testing.md`,
`style.md`.

## 1. Inventory: every access read today

`M` = a membership read, `P` = a project read, `U` = a use of `toVisibleProjectsWhere`. "Moves" rows
are replaced in this change; "stays" rows are not an access check.

| #   | File · method                                                              | Query                                                                                                         | Answers                                                              | Callers                                                                     | Fate                    |
| --- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------- | ----------------------- |
| M1  | `realtime-access` · `canJoinWorkspace`                                     | `membership.count` where `{ userId, workspaceId, role: { not: GUEST } }`                                      | a member, not a guest                                                | gateway `joinWorkspace`                                                     | moves                   |
| M2  | `realtime-access` · `canJoinProject`, step 1                               | `membership.findFirst` where `{ userId, workspace: { projects: { some: { id } } } }` select role, ws id       | role of the user in the project's workspace                          | gateway `joinProject`                                                       | moves                   |
| M2b | `realtime-access` · `canJoinProject`, step 2                               | `project.count` where `{ ...toVisibleProjectsWhere(...), id: projectId }` (also **U1**)                       | does the user see the project                                        | gateway `joinProject`                                                       | moves                   |
| M3  | `workspace-member.guard` · `canActivate`                                   | `membership.findFirst` where `{ userId, workspace: { slug } }` select `{ role, workspace: WORKSPACE_SELECT }` | member of the workspace + its role + row                             | 12 controllers with `@WorkspaceMember` (every `workspaces/:slug/...` route) | moves                   |
| M4  | `tasks.service` · `canSeeProject`, step 1                                  | `membership.findUnique` `userId_workspaceId` select `{ id, role }`                                            | the assignee is a member, role                                       | `assertAssignee` (create, update)                                           | moves                   |
| M5  | `tasks.service` · `canSeeProject`, step 2                                  | `projectGuest.findFirst` where `{ projectId, membershipId }` select `{ id }`                                  | a guest is added to the project                                      | same                                                                        | moves                   |
| M6  | `project-guests.service` · `add`                                           | `membership.findUnique` `userId_workspaceId` select `{ id, role }`                                            | the target is a member (404) and a guest (422)                       | `POST .../guests`                                                           | moves                   |
| M7  | `invite-link.service` · `findMemberPreview`                                | `membership.findUnique` `userId_workspaceId` select `{ userId }`                                              | is the caller already a member                                       | invite preview                                                              | moves                   |
| P1  | `projects.service` · `findVisible`                                         | `project.findFirst` where `{ ...toVisibleProjectsWhere(context, userId), key }` select `PROJECT_SELECT`       | the project for a reader, else 404                                   | 7 outside + 5 inside `ProjectsService`                                      | moves                   |
| P2  | `projects.service` · `findForWrite`                                        | `findVisible` + `archivedAt` → `409 PROJECT_ARCHIVED`                                                         | the project for a writer                                             | 11 outside + `update`                                                       | moves                   |
| P3  | `project-guests.service` · `findProject`                                   | `project.findFirst` where `{ workspaceId, key }` select `{ id, name, key }`                                   | the project of the workspace, else 404 (routes are owner/admin only) | `list`, `add`, `remove`                                                     | stays (decided)         |
| U2  | `projects.service` · `list`                                                | `project.findMany` where `toVisibleProjectsWhere(context, userId)`                                            | the projects a reader sees                                           | `GET .../projects`                                                          | util moves, query stays |
| S1  | `projects.service` · `delete`                                              | `transaction.membership.findMany` where `{ workspaceId, OR: [ not GUEST, projects some { projectId } ] }`     | who sees the project (revoke audience)                               | `delete`                                                                    | stays (Q1)              |
| S2  | `projects.service` · `findSeeds`                                           | `transaction.project.findFirst` where `{ workspaceId, key: copyStatusesFrom }`                                | the source of the seeds (owner/admin route)                          | `create`                                                                    | stays                   |
| S3  | `members.service` · `list`, `find`, `changeRole`, `remove`, `revokeAccess` | `membership.findMany`, `findUnique` (`MEMBER_SELECT`), `updateMany`, `deleteMany`; `project.findMany`         | member management inside the owner module; the project ids to revoke | members routes                                                              | stays                   |
| S4  | `workspaces.service` · `list`, `create`, `transfer`, `remove`              | `membership.findMany` / `updateMany` / nested create; `project.findMany` in the delete transaction            | the user's workspaces, owner transfer, delete audience               | workspaces routes                                                           | stays                   |
| S5  | `invite-link.service` · `accept`                                           | `transaction.membership.createMany`                                                                           | write: joins by an invite                                            | join                                                                        | stays                   |
| S6  | `tasks.utils` · `canUpdateTask`, `canMoveTask`, `canDeleteTask`            | no query: `context.role !== GUEST`                                                                            | what a role may do with a task                                       | tasks service                                                               | stays                   |

Counts: **6** membership access reads to replace (M1, M2, M3, M4, M6, M7), **1** project-guest read
(M5), **4** project reads (M2b, P1, P2 on top of P1, P3), **3** uses of the util (U1 in M2b, U2, and
P1), **18** external calls of `findVisible` / `findForWrite` (tasks 3 + 4, statuses 1 + 1, labels
1 + 3, comments 1 + 3, feed 1) and 5 internal ones. Membership and project reads that stay: S1 to
S5, all of them management or write paths of their own module (S1 is the revoke audience, the
converse of the visibility condition; Q1).

## 2. The two services

Both are leaves: `PrismaService` is global, `ProjectAccessService` takes nothing else. Neither
imports `RealtimeModule`, `AuditModule` or a feature module. A method returns a row or a boolean and
throws only the two exceptions the callers throw today; no method without a caller.

### `WorkspaceAccessService` (`modules/workspaces/access/`)

| Method                                              | Returns                                                     | No access | Replaces       |
| --------------------------------------------------- | ----------------------------------------------------------- | --------- | -------------- |
| `findMember(userId: string, workspaceId: string)`   | `Promise<WorkspaceMembership \| null>` (`{ id, role }`)     | `null`    | M4, M6, M7     |
| `findContext(userId: string, slug: string)`         | `Promise<WorkspaceContext \| null>` (`{ role, workspace }`) | `null`    | M3 (the guard) |
| `isFullMember(userId: string, workspaceId: string)` | `Promise<boolean>`                                          | `false`   | M1             |

The callers keep their own refusal: the guard throws `404 Workspace not found` (and `403` for a role
it does not allow), `add` throws `404 Member not found`, the invite preview returns nothing, the
socket answers `{ ok: false }`. The service never throws, so a status code cannot move.

### `ProjectAccessService` (`modules/tracker/projects/access/`)

| Method                                                                 | Returns               | No access                                                                                   | Replaces                              |
| ---------------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------- |
| `findVisible(context: WorkspaceContext, userId: string, key: string)`  | `Promise<ProjectRow>` | `NotFoundException(PROJECT_NOT_FOUND_MESSAGE)`                                              | P1                                    |
| `findForWrite(context: WorkspaceContext, userId: string, key: string)` | `Promise<ProjectRow>` | the same `404`; an archived project: `ConflictException` with `ERROR_CODE.PROJECT_ARCHIVED` | P2                                    |
| `canSee(userId: string, projectId: string)`                            | `Promise<boolean>`    | `false`                                                                                     | M2 + M2b (socket), M4 + M5 (assignee) |

`toVisibleProjectsWhere(visibility: ProjectVisibility, userId: string)` and `ProjectVisibility` move
from `shared/` into the same folder; the util is exported for `ProjectsService.list` (the list needs
the condition, not a single row). The signature keeps its shape; the multi-field destructuring in
the parameter becomes a destructuring in the body (the author's API style), the returned object is
the same. `findVisible` and `findForWrite` keep their `(context, userId, key)` parameters: that is
the route path (`slug` is already resolved by the guard into `context`), and the 18 callers do not
change shape. `canSee` is the id path of the socket and of the assignee check.

`canSee` is one read: `project.count({ where: { id, ...toProjectsOfUserWhere(userId) } })` > 0,
where the condition is `OR` of a project of a workspace the user is a non-guest member of
(`workspace.memberships.some`) and a project the user was added to
(`guests.some.membership.userId`). It does not need `WorkspaceAccessService`: a join runs on every
`project:join` and every assignee check, so it stays one round trip.

## 3. Old query and new call, row by row

| #        | Old                                                                                                                    | New                                                                                       | Same?                                                                                                                                                                                                                                                                                                                |
| -------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M1       | `membership.count({ userId, workspaceId, role: { not: GUEST } }) > 0`                                                  | `WorkspaceAccessService.isFullMember`: the same call                                      | literally identical                                                                                                                                                                                                                                                                                                  |
| M3       | `membership.findFirst({ userId, workspace: { slug } }, select role + WORKSPACE_SELECT)`                                | `findContext`: the same call, the select constant moves with it                           | literally identical                                                                                                                                                                                                                                                                                                  |
| M4       | `membership.findUnique(userId_workspaceId, select id, role)`                                                           | `findMember`: the same call                                                               | literally identical                                                                                                                                                                                                                                                                                                  |
| M6       | same as M4                                                                                                             | `findMember`                                                                              | literally identical                                                                                                                                                                                                                                                                                                  |
| M7       | `membership.findUnique(userId_workspaceId, select userId)`                                                             | `findMember` (select `id, role`), the result is only tested for `null`                    | **superset select**, nothing observable                                                                                                                                                                                                                                                                              |
| P1       | `project.findFirst({ ...toVisible(context, userId), key }, PROJECT_SELECT)`; 404                                       | `ProjectAccessService.findVisible`: the same call, the same message                       | literally identical                                                                                                                                                                                                                                                                                                  |
| P2       | `findVisible`, then `archivedAt` → 409                                                                                 | `findForWrite`: the same two steps in the same order (404 before 409)                     | literally identical                                                                                                                                                                                                                                                                                                  |
| M2 + M2b | `membership.findFirst({ userId, workspace: { projects: { some: { id } } } })` then `project.count({ ...visible, id })` | `canSee`: one `project.count` with the `OR` of a non-guest membership and a `guests some` | **not identical**: one read fewer (the membership is a relation filter); the same answer for every case: no project / no membership → false, non-guest → true, guest → the same `guests some` condition                                                                                                              |
| M4 + M5  | `membership.findUnique` then, for a guest, `projectGuest.findFirst({ projectId, membershipId })`                       | `canSee(assigneeId, projectId)`                                                           | **not identical**: the guest branch is the `guests: { some: { membership: { userId } } }` of the shared condition instead of `membershipId`; equal because `add` only creates a `project_guests` row for a membership of the project's own workspace (a unique `userId + workspaceId` gives one membership per user) |
| U2       | `where: toVisibleProjectsWhere(context, userId)`                                                                       | the same util from `./access`                                                             | literally identical                                                                                                                                                                                                                                                                                                  |

The non-identical rows are M2 + M2b, M4 + M5 and M7. Their equivalence is covered by the unit specs
of `canSee` (below) and by the existing e2e and integration cases of guests (section 6).

## 4. Module graph

Before (`→` imports):

```text
ProjectsModule  → RealtimeModule, AuditModule, TaskHistoryModule        exports ProjectsService
StatusesModule  → RealtimeModule, ProjectsModule, TaskHistoryModule
LabelsModule    → RealtimeModule, ProjectsModule
TasksModule     → RealtimeModule, ProjectsModule, TaskHistoryModule
TaskCommentsModule → RealtimeModule, ProjectsModule
TaskFeedModule  → ProjectsModule, UsersModule
RealtimeModule  → JwtModule, SessionsModule, UsersModule               own RealtimeAccessService (Prisma)
WorkspacesModule → RealtimeModule, AuditModule, UsersModule
MembersModule   → RealtimeModule, AuditModule, TaskHistoryModule
InvitesModule   → AuditModule
```

After:

```text
WorkspaceAccessModule (@Global) → (PrismaModule is global)              exports WorkspaceAccessService
ProjectAccessModule   → (WorkspaceAccessModule is global)              exports ProjectAccessService

ProjectsModule  → RealtimeModule, AuditModule, TaskHistoryModule, ProjectAccessModule   exports nothing
StatusesModule  → RealtimeModule, ProjectAccessModule, TaskHistoryModule
LabelsModule    → RealtimeModule, ProjectAccessModule
TasksModule     → RealtimeModule, ProjectAccessModule, TaskHistoryModule
TaskCommentsModule → RealtimeModule, ProjectAccessModule
TaskFeedModule  → ProjectAccessModule, UsersModule
RealtimeModule  → JwtModule, SessionsModule, UsersModule, ProjectAccessModule
WorkspacesModule, MembersModule, InvitesModule: unchanged imports
WorkspacesGroupModule → WorkspaceAccessModule, WorkspacesModule, MembersModule, InvitesModule
```

- **Leaves, no cycle.** `WorkspaceAccessModule` imports nothing of ours; `ProjectAccessModule`
  imports only `WorkspaceAccessModule`; no edge leads back. `RealtimeModule` and `ProjectsModule`
  import the access modules, the access modules import neither: the old `ProjectsModule` →
  `RealtimeModule` direction is untouched and `RealtimeModule` no longer needs `ProjectsService`, so
  there is no `forwardRef`. At file level the access folders import only `@common/prisma`,
  `@atrium/shared`, `@modules/workspaces/access` and, inside the sub-feature, the parent's
  `../projects.constants` and `../projects.types` (never the parent's index or service).
- **Why `WorkspaceAccessModule` is `@Global()`.** `WorkspaceMemberGuard` is instantiated in the
  module of every controller that uses `@WorkspaceMember`, so each such module must see
  `WorkspaceAccessService`. It is global like `PrismaModule`, used by every workspace route; no
  feature module lists it, and `ProjectAccessModule` and `RealtimeModule` do not either.
  `ProjectAccessModule` is a normal module imported by its consumers. If the author chooses explicit
  imports, the change is one decorator and ten import lines (Q5). Importing `ProjectsModule` stops:
  it exports nothing, and only `TrackerModule` lists it.
- **The five consumers.** `StatusesModule`, `LabelsModule`, `TaskCommentsModule`, `TaskFeedModule`
  and also `TasksModule` (it uses `findVisible`, `findForWrite` and `canSee`, nothing else of
  `ProjectsService`) swap `ProjectsModule` for `ProjectAccessModule`.
- **Group modules.** `WorkspaceAccessModule` IS listed first in the `imports` of
  `WorkspacesGroupModule`: it is a feature of the group, like `UsersModule` and `SessionsModule` in
  `IdentityModule`. `ProjectAccessModule` is NOT listed in `TrackerModule`: a sub-feature without
  routes, like `TaskHistoryModule`. `/openapi.json` stays byte-identical (compared in phase 2).
- **`RealtimeAccessService` is removed.** After the move it would be two one-line delegations
  (`isFullMember`, `canSee`) with a different name, an abstraction that removes no duplication.
  `RealtimeGateway` injects the two access services and its `join` callbacks read `isFullMember` /
  `canSee`; the room rules stay in the gateway as they are (a guest never joins a workspace room; a
  project room goes by `canSee`). `realtime.module.ts` drops the provider and imports the two
  modules; no file of `modules/realtime` mentions Prisma. Files touched there:
  `realtime.gateway.ts`, `realtime.module.ts`, the deleted `realtime-access.service.ts`; not the
  files MY-616 edits.

## 5. Files

New, `modules/workspaces/access/` (a feature of the group, imported as
`@modules/workspaces/access`):

| File                                                                                           | Holds                                                                                                                                                                                                      |
| ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `workspace-member.guard.ts`, `workspace-member.decorator.ts`, `current-workspace.decorator.ts` | moved with `git mv` from `workspaces/workspaces` (own commit); with them `WORKSPACE_ROLES_KEY`, `WORKSPACE_NOT_FOUND_MESSAGE`, `WORKSPACE_FORBIDDEN_MESSAGE`, `WORKSPACE_EDITOR_ROLES`, `WorkspaceRequest` |
| `workspace-access.module.ts`                                                                   | `WorkspaceAccessModule`                                                                                                                                                                                    |
| `workspace-access.service.ts`                                                                  | `WorkspaceAccessService`: `findMember`, `findContext`, `isFullMember`                                                                                                                                      |
| `workspace-access.constants.ts`                                                                | `WORKSPACE_SELECT` (moved from `workspaces.constants.ts`), `MEMBERSHIP_SELECT`                                                                                                                             |
| `workspace-access.types.ts`                                                                    | `WorkspaceRow`, `WorkspaceContext` (moved from `workspaces.types.ts`), `WorkspaceMembership`                                                                                                               |
| `index.ts`                                                                                     | the module, the service, `WORKSPACE_SELECT`, the types                                                                                                                                                     |

New, `modules/tracker/projects/access/` (a sub-feature, imported as
`@modules/tracker/projects/access`, relatively as `./access` by `ProjectsService`):

| File                        | Holds                                                           |
| --------------------------- | --------------------------------------------------------------- |
| `project-access.module.ts`  | `ProjectAccessModule`                                           |
| `project-access.service.ts` | `ProjectAccessService`: `findVisible`, `findForWrite`, `canSee` |
| `project-access.utils.ts`   | `toVisibleProjectsWhere`                                        |
| `project-access.types.ts`   | `ProjectVisibility`                                             |
| `index.ts`                  | the module, the service, `toVisibleProjectsWhere`               |

Leaves `shared/`: `utils/project-visibility.utils.ts`, `types/project-visibility.types.ts` (the
`types/` folder is empty and goes, with its index). Leaves `ProjectsService`: `findVisible`,
`findForWrite` and the imports they needed (the imports they alone needed (`ConflictException` if
unused, `ERROR_CODE`, `PROJECT_ARCHIVED_MESSAGE`) go; the constants stay in `projects.constants.ts`,
where the access folder imports them). `ProjectsService` keeps `list` (with the util), `open`,
`create`, `update`, `archive`, `restore`, `delete`, the seeds. `WorkspaceMemberGuard` loses
`PrismaService` for `WorkspaceAccessService`. `WorkspaceContext` lives in `workspaces/access`: the
28 files that import it from `@modules/workspaces/workspaces` switch to `@modules/workspaces/access`
in the same commit, mechanical (Q4).

## 6. Tests

The existing tests are the isolation net and their expectations stay as they are; new unit specs are
written first.

New specs in `apps/api/tests/unit/` (the unit project runs without a database; they build the
service over the shared `fakePrisma` and the seed helpers, `new ProjectAccessService(fakePrisma)`,
no mock of the service under test; Q3):

- `unit/workspaces/workspace-access.service.spec.ts`, `describe('WorkspaceAccessService')`:
  - `findMember`: returns the id and role of a member; returns the guest role of a guest; `null` for
    a stranger; `null` for a member of another workspace; `null` for an unknown workspace id.
  - `findContext`: returns the role and the workspace row of a member by slug; the row holds only
    the selected fields; `null` for an unknown slug; `null` for a member of another workspace; the
    guest gets their `guest` role.
  - `isFullMember`: true for owner, admin and member; false for a guest; false for a stranger; false
    for a member of another workspace.
- `unit/tracker/projects/project-access.service.spec.ts`, `describe('ProjectAccessService')`:
  - `findVisible`: a member, an admin and the owner get any project of the workspace; a guest gets a
    project they were added to; a guest gets `404` for another project of the workspace; `404` for a
    key of another workspace; `404` for an unknown key; returns `PROJECT_SELECT` fields only.
  - `findForWrite`: an active project is returned; an archived one is a `409` with
    `PROJECT_ARCHIVED`; a guest without access to an archived project gets `404`, not `409`; a
    foreign key is `404`.
  - `canSee`: true for a member, true for a guest of the project, false for a guest of another
    project, false for a stranger, false for a member of another workspace, false for an unknown
    project id, true for a project that is archived (reading is allowed).
- `unit/tracker/projects/project-access.utils.spec.ts`, `describe('toVisibleProjectsWhere')`: a
  member and an admin get `{ workspaceId }`; a guest gets the workspace and
  `guests: { some: { membership: { userId } } }`.

Seen failing first: each spec imports a module that does not exist yet, so its first run is a red
import error (`testing.md` allows it); it is committed with the code that makes it green (no
separate `test:` commit). Then the callers move with the suite green. For the non-identical rows I
also break the new `canSee` guest branch once (return `true` for any member) and see the guest specs
fail.

Safety net, untouched (all names are existing files):

- e2e, guard and workspace: `e2e/workspaces/workspaces/workspace-member/guard.e2e.spec.ts`,
  `.../workspace.e2e.spec.ts`, `workspaces.e2e.spec.ts`; invites:
  `e2e/workspaces/invites/invite-link.e2e.spec.ts`; members:
  `e2e/workspaces/members/change-role.e2e.spec.ts`.
- e2e, project and its parts, foreign and guest cases: `e2e/tracker/projects/open.e2e.spec.ts`,
  `list.e2e.spec.ts`, `archive.e2e.spec.ts`, `guests.e2e.spec.ts`;
  `e2e/tracker/statuses/list.e2e.spec.ts`;
  `e2e/tracker/labels/{create,update,delete,list}.e2e.spec.ts`;
  `e2e/tracker/tasks/{open,list,create,update,move,delete, board,assignees,labels}.e2e.spec.ts`,
  `comments/*`, `feed/*`.
- integration: `integration/realtime.integration.spec.ts` (workspace room: member, stranger, guest;
  project room: owner, member, another workspace, guest of the project only),
  `realtime-events/revoke.integration.spec.ts`,
  `tracker/projects/{guests,projects,manage}.integration.spec.ts`, `tracker/statuses`,
  `tracker/tasks/*`, `workspaces/workspaces/workspace-member.integration.spec.ts`,
  `workspaces/invites/invite-link.integration.spec.ts`.

## 7. Commits

Every commit is green on `pnpm lint`, `pnpm typecheck` and `pnpm --filter @atrium/api test`; the
integration suite is run after the last code commit and after the realtime one.

1. `docs: plan the access services of the API` (this file).
2. `refactor: add WorkspaceAccessService and use it in the guard, the invite preview and the guest add`:
   the folder `workspaces/access/` with its spec (red first), `WORKSPACE_SELECT`, `WorkspaceRow` and
   `WorkspaceContext` moved in, the guard, `InviteLinkService` and `ProjectGuestsService.add` on
   `findContext` / `findMember`, `@Global()` `WorkspaceAccessModule`, its line in
   `WorkspacesGroupModule`.
3. `refactor: move the workspace guard and decorators into workspaces/access`: `git mv` of the guard
   and the two decorators with their constants and `WorkspaceRequest`; every feature imports one
   path `@modules/workspaces/access`; no re-export from `workspaces/workspaces`; the guard specs
   move to mirror the source (names and expectations unchanged). Its own commit so that it can be
   dropped.
4. `refactor: add ProjectAccessService and move the project lookups onto it`: the folder
   `projects/access/` with its two specs (red first), the util and type out of `shared/`,
   `findVisible` / `findForWrite` out of `ProjectsService`, the five tracker services and modules,
   `canSee` instead of `canSeeProject`, `ProjectsModule` exports nothing.
5. `refactor: let the realtime gateway use the access services`: `RealtimeAccessService` deleted;
   integration run.
6. `docs: say where the access check lives`: section 9.

## 8. Left for MY-618 (not done here)

Reads of statuses, labels, tasks and comments through their owners' services (`StatusesService`
reading tasks, a task read by id in comments, `TaskHistoryService` writing task rows, the label
reads in tasks); any change of a role, a rule or an error code; the revoke-audience reads: the
`transaction.membership.findMany` of `ProjectsService.delete` (S1), a membership read outside its
owner and the one `membership` read left outside `modules/workspaces`, and S3, S4; a repository
layer.

## 9. Docs

**`ai/rules/architecture.md`** (185 lines, already over): no new bullet, one sentence appended to
the existing bullet "A module uses another module only through what its `index.ts` exports": "Who a
person is in a workspace and which project they see is asked of the leaf modules
`WorkspaceAccessModule` (`modules/workspaces/access`) and `ProjectAccessModule`
(`modules/tracker/projects/access`), never read through a Prisma call of one's own (decision
`leaf-access-services`)."

**`ai/rules/security.md`** (136 lines): replace, do not append.

- "Real-time":
  `"... a non-guest member for a workspace room, toVisibleProjectsWhere for a project room, so a guest ..."`
  becomes `"... \`isFullMember\` of \`WorkspaceAccessService\` for a workspace room, \`canSee\` of
  \`ProjectAccessService\` for a project room, so a guest ..."`.
- "Workspace routes":
  `"... finds the membership of the auth user in that workspace in one query ..."` becomes
  `"... finds the membership of the auth user through \`WorkspaceAccessService\` in one query ..."`.
- "Roles": `"... in the one \`where\` the projects service builds ..."`becomes`"... in the one
  \`where\` of \`ProjectAccessService\` ..."`.
- "Isolation": one bullet added,
  `"The membership of a user and the visibility of a project are read only through \`WorkspaceAccessService\`
  and \`ProjectAccessService\`: a new module asks them, it does not copy the
  condition."`; to stay within the limit, the bullet "Access is checked in three places ..." is merged into it: `"Access
  is checked in three places: every API request, joining a WebSocket room and opening a document in
  the collaboration server, each through the access services."`

**`ai/rules/testing.md`** (128 lines): one clause in "Kinds of tests": "a service is tested through
HTTP in e2e, not as a unit" gains "except an access service, which has no route of its own: it is a
unit over the shared fake" (Q3).

**Decision** `ai/decisions/2026-12-10-leaf-access-services.md`, Date `2026-12-10`, Status
`accepted`; about 25 lines.

- Context: the membership and the visibility condition were written in six places through Prisma;
  `RealtimeModule` could not use `ProjectsService` (`ProjectsModule` imports `RealtimeModule`), so
  the condition sat in `shared/`; 18 calls pulled the whole `ProjectsModule` into five feature
  modules.
- Decision: two leaf modules (`WorkspaceAccessModule` → `PrismaService`; `ProjectAccessModule` →
  `PrismaService`, `WorkspaceAccessService`), returning rows or booleans, throwing only the project
  `404` and `409`; features, the guard and the gateway use them; `RealtimeAccessService` is removed.
- Consequences: a new module that needs "does this user see the project" imports
  `ProjectAccessModule`, not `ProjectsModule`; `WorkspaceAccessModule` is global, so no workspace
  route module imports it; the guard and the decorators live in its folder; the visibility condition
  has one home.
- Rejected: `forwardRef` between `ProjectsModule` and `RealtimeModule` (it hides a wrong direction
  of dependency and fails at runtime, not at compile time); the condition as a util in `shared/`
  (`shared/` holds code without DI and here the condition came with a type of the tracker domain;
  two callers still ran their own queries around it); explicit imports of `WorkspaceAccessModule` in
  ten modules.
- Index: one line in `ai/decisions/README.md` under "API and data", after the domain-groups line.

**`ai/map/api.md`**: rows, replacing the `src/shared/` cell `setup/, constants/, types/, utils/`
with `setup/, constants/, utils/`; new rows
`src/modules/workspaces/access/ | WorkspaceAccessService: member, context by slug, full member; a leaf`
and
`src/modules/tracker/projects/access/ | ProjectAccessService: findVisible, findForWrite, canSee; a leaf`;
the realtime row stays (it still says gateway, adapter, `RealtimeService`). One line in
`ai/superpowers/plans/README.md`.

## 10. Decisions on the open questions (orchestrator, final)

- Q1 = leave S1 where it is (section 8). Q2 = no: `ProjectGuestsService.findProject` stays; only M6
  moves.
- Q3 = yes: unit specs over the shared `fakePrisma` and one sentence in `testing.md`. Q6 =
  `RealtimeAccessService` removed.
- Q4 (pending author, cheap to flip): the guard, both decorators and their constants and types go to
  `modules/workspaces/access/` with the service, in a commit of their own after the service commit;
  `MEMBER_NOT_FOUND_MESSAGE` and everything about CRUD stay in `workspaces/workspaces`.
  `workspaces/access` then imports `getCurrentUser` from `identity/auth`; `realtime` →
  `workspaces/access` → `identity/auth` is a chain, not a cycle (confirmed by a server start).
- Q5 (pending author, cheap to flip): `@Global()` on `WorkspaceAccessModule`.
