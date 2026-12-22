# Models only through the service of their owner

**Goal:** MY-618: every Prisma model has one owner module, and a model of another module is read and
written only through a method of its owner's service. Refactoring only: routes, status codes, error
bodies, socket events and the OpenAPI document do not change, so there is no spec. Fifth issue of
the stage «12. Порядок в API».

**Decisions:** `leaf-access-services` (the two access leaves stay the readers of membership and
visibility), `api-subfeatures-in-the-parent-folder`, `api-domain-groups`, `task-labels`,
`task-history-apart-from-audit`, `realtime-events-after-saving`, `nest-decorator-metadata`,
`api-import-order-by-role` (`pnpm lint:fix`). **Rules:** `architecture.md` (layers, Data access),
`security.md` (Isolation), `testing.md`, `style.md`, `docs.md`. **Author's answers** (the issue,
«Решения автора» and «Решения»): a leaf `tasks/cascade` with `TaskCascadeService`; `membership`
strictly through `MembersService` (the access reads stay in `WorkspaceAccessService`); the feed
pages in `TaskHistoryService` and `TaskCommentsService`; `MembersModule` and `WorkspacesModule`
import `ProjectsModule`; the owner of `taskLabel` is labels; the revoke audience of a deleted
project is `WorkspaceAccessService.findProjectViewerIds`; `MEMBER_NOT_FOUND_MESSAGE` moves to
`workspaces/access`; an owner's method returns `null` / `false` and the caller throws, except
`TasksService.findId` (404).

## 1. Owners

| Model                     | Owner module                            | Readers besides the owner                                   |
| ------------------------- | --------------------------------------- | ----------------------------------------------------------- |
| `user`                    | `identity/users`                        | —                                                           |
| `refreshToken`            | `identity/sessions`                     | —                                                           |
| `passwordResetLink`       | `identity/password-reset`               | —                                                           |
| `auditEvent`              | `audit`                                 | —                                                           |
| `workspace`               | `workspaces/workspaces`                 | —                                                           |
| `membership`              | `workspaces/members`                    | `workspaces/access` (who is who, the revoke audience)       |
| `invite`                  | `workspaces/invites`                    | —                                                           |
| `project`, `projectGuest` | `tracker/projects` (guests sub-feature) | `tracker/projects/access` (visibility)                      |
| `status`                  | `tracker/statuses`                      | —                                                           |
| `label`, `taskLabel`      | `tracker/labels`                        | —                                                           |
| `task`                    | `tracker/tasks`                         | `tasks/cascade` writes the bulk changes other modules cause |
| `taskEvent`               | `tasks/history`                         | —                                                           |
| `taskComment`             | `tasks/comments`                        | —                                                           |

Allowed in a query of one's own model: a relation filter (`where: { project: { workspaceId } }`,
`status: { category }`, `membership: { userId }`) and a nested `select` of a relation
(`status: { select }`, `taskLabels`). Not allowed: a nested write into another model
(`memberships: { create }` in `workspace.create`).

## 2. Inventory: every foreign access today, and its new call

`tx` = the transaction client the call already runs in; the new method takes it as its last
parameter, so every row stays in the same transaction as before. A method with a caller outside a
transaction defaults it to `this.prisma` (as `UsersService.updatePasswordHash` does).

| #   | Where today                                 | Foreign access                                                 | New call                                                                       |
| --- | ------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| S1  | `TasksService.board`                        | `status.findMany` (`STATUS_SELECT`, `STATUS_ORDER`)            | `StatusesService.findAll(projectId)` (also `list` uses it)                     |
| S2  | `TasksService.findStatusCategory` (tx)      | `status.findFirst` id + project → category; 400 if none        | `StatusesService.findCategory(projectId, statusId, tx)` → `null`; Tasks throws |
| S3  | `TasksService.findNewTaskStatus` (tx)       | two `status.findFirst` by category; 409 if none                | `StatusesService.findNewTaskStatus(projectId, tx)` → `null`; Tasks throws      |
| S4  | `TaskFeedService.list`                      | `status.findMany` by ids in the project (`FEED_STATUS_SELECT`) | `StatusesService.findByIds(projectId, ids)`; `FEED_STATUS_SELECT` removed      |
| S5  | `ProjectsService.create` / `findSeeds` (tx) | `status.findMany` of the source, `status.createMany`           | `StatusesService.createDefaults(projectId, tx)`, `copy(fromId, toId, tx)`      |
| L1  | `TasksService.replaceLabels` (tx)           | `label.count` of the ids in the project                        | `LabelsService.areInProject(projectId, labelIds, tx)` → `boolean`              |
| L2  | `TasksService.replaceLabels` (tx)           | `taskLabel.deleteMany` + `createMany`                          | `LabelsService.replaceTaskLabels(taskId, labelIds, tx)`                        |
| L3  | `TaskFeedService.list`                      | `label.findMany` by ids in the project                         | `LabelsService.findByIds(projectId, ids)`                                      |
| L4  | `ProjectsService.create` / `findSeeds` (tx) | `label.findMany` of the source, `label.createMany`             | `LabelsService.copy(fromId, toId, tx)`                                         |
| P1  | `TasksService.create` (tx)                  | `project.update` `taskCounter` increment                       | `ProjectsService.nextTaskNumber(projectId, tx)`                                |
| P2  | `TasksService.move` (tx)                    | `$queryRaw … FROM "projects" … FOR UPDATE`, first in the tx    | `ProjectsService.lock(projectId, tx)`, still the first statement               |
| P3  | `MembersService.revokeAccess`               | `project.findMany` ids of the workspace                        | `ProjectsService.findIds(workspaceId)`                                         |
| P4  | `WorkspacesService.delete` (tx)             | `project.findMany` ids of the workspace                        | `ProjectsService.findIds(workspaceId, tx)`                                     |
| G1  | `MembersService.changeRole` (tx)            | `projectGuest.deleteMany` of the member                        | `ProjectGuestsService.removeFromAll(workspaceId, userId, tx)`                  |
| G2  | `WorkspacesService.transfer` (tx)           | the same                                                       | the same                                                                       |
| T1  | `StatusesService.remove` (tx)               | `task.findMany` ids in the status                              | `TaskCascadeService.findIdsInStatus(statusId, tx)`                             |
| T2  | `StatusesService.moveTasks` (tx)            | `task.updateMany` status, `closedAt`, history                  | `TaskCascadeService.moveToStatus(taskIds, source, target, actorId, tx)`        |
| T3  | `StatusesService.syncClosedAt` (tx)         | two `task.updateMany` of `closedAt`                            | `TaskCascadeService.syncClosedAt(statusId, category, tx)`                      |
| T4  | `TaskHistoryService.clearAssignee` (tx)     | `task.findMany` + `updateMany`; callers members, guests        | `TaskCascadeService.clearAssignee(…)`, the same signature                      |
| T5  | `TaskCommentsService.findTaskId`            | `task.findFirst` by number; 404                                | `TasksService.findId(projectId, number)` (throws the same 404)                 |
| T6  | `TaskFeedService.findTaskId`                | the same                                                       | the same                                                                       |
| H1  | `TaskFeedService.findEntries`               | `taskEvent.findMany` page                                      | `TaskHistoryService.findFeedPage(taskId, size, before)`                        |
| C1  | `TaskFeedService.findEntries`               | `taskComment.findMany` page                                    | `TaskCommentsService.findFeedPage(taskId, size, before)`                       |
| M1  | `ProjectsService.delete` (tx)               | `membership.findMany` who sees the project                     | `WorkspaceAccessService.findProjectViewerIds(workspaceId, projectId, tx)`      |
| M2  | `WorkspacesService.list`                    | `membership.findMany` of the user with the workspace           | `MembersService.findWorkspacesOf(userId)`                                      |
| M3  | `WorkspacesService.delete` (tx)             | `membership.findMany` user ids                                 | `MembersService.findUserIds(workspaceId, tx)`                                  |
| M4  | `WorkspacesService.transfer` (tx)           | `membership.updateMany` promote; 404 if none                   | `MembersService.promoteToOwner(workspaceId, userId, tx)` → `boolean`           |
| M5  | `WorkspacesService.transfer` (tx)           | `membership.updateMany` demote; 403 if none                    | `MembersService.demoteOwner(workspaceId, userId, tx)` → `boolean`              |
| M6  | `WorkspacesService.insert` (tx)             | nested `memberships: { create }` in `workspace.create`         | `MembersService.addOwner(workspaceId, userId, tx)` after the create            |
| M7  | `InviteLinkService.accept` (tx)             | `membership.createMany` `skipDuplicates`                       | `MembersService.join(workspaceId, userId, role, tx)` → `boolean` (joined)      |
| U1  | `PasswordResetService.createLink` (tx)      | `user.findUnique` id                                           | `UsersService.exists(userId, tx)` → `boolean`                                  |

Nothing else: `LabelsService.remove` counts `taskLabel`, which labels now own;
`ProjectGuestsService.findProject` reads `project` inside its own module; the nested selects of
`TASK_SELECT` and `TASK_HISTORY_SELECT` stay.

Equivalence notes:

- **S5, L4.** Today the seeds are read before `project.create`, now after it, in the same
  transaction; the source project is still looked up by `ProjectsService` first and its `400` is
  thrown before any write. Ranks still come from `withInitialRanks` over the source order
  (`STATUS_ORDER`), labels in `LABEL_ORDER`.
- **M6.** One statement becomes two in the same transaction; a unique slug still fails on
  `workspace.create`, before the membership is written, so the slug retry loop is unchanged.
- **P2.** `lock` runs `SELECT "id" FROM "projects" WHERE "id" = $1::uuid FOR UPDATE`; it stays the
  first call in the transaction of `move`, so two parallel moves in one project still queue.
- **T1, T2.** The order of `remove` stays: find the status, validate `moveTo`, check the required
  statuses, read the task ids, `400 MOVE_TO_REQUIRED` when there are tasks and no target, move,
  delete the status.
- **L1, L2.** `TasksService` dedupes the ids once and passes the same list to both, as
  `replaceLabels` does today.

## 3. New code

- `tracker/tasks/cascade/`: `TaskCascadeModule` (imports `TaskHistoryModule`, exports
  `TaskCascadeService`), `task-cascade.service.ts`, `index.ts`. A sub-feature of `tasks`: imports
  `../history`, never the tasks index. `TaskHistoryService` keeps `record` and gains `findFeedPage`.
- `FeedCursor`, `toOlderThan` and `FEED_ORDER` move from `tasks/feed` to the `tasks` feature's
  types, utils and constants: history and comments need them, and importing `../feed` would be a
  file cycle (feed imports both). The feed's select constants move to their owners:
  `TASK_EVENT_FEED_SELECT` to history, `TASK_COMMENT_FEED_SELECT` to comments, with their row types;
  the mapping (`toEventEntry`, `toCommentEntry`, `mergeFeedEntries`) stays in feed.
- `STATUS_SELECT`, `STATUS_ORDER` → `statuses.constants`; `LABEL_SELECT`, `LABEL_ORDER` →
  `labels.constants`; `label.constants.ts` and `status.constants.ts` leave `shared/constants`.
  `DEFAULT_STATUSES`, `STATUS_SEED_SELECT` → statuses; `LABEL_SEED_SELECT` → labels; `ProjectSeeds`,
  `StatusSeed`, `LabelSeed` go with them or go away.
- `MEMBER_NOT_FOUND_MESSAGE` → `workspace-access.constants` (members, guests and workspaces import
  it from there).
- Indexes export only what is imported from outside: `StatusesService`, `LabelsService`,
  `ProjectsService`, `ProjectGuestsService`, `TasksService`, `TaskCommentsService`,
  `MembersService`, `TaskCascadeModule` / `TaskCascadeService`, and the row types callers need
  (`StatusRow`, `LabelRow`, the feed rows).

## 4. Module graph

```text
TaskCascadeModule  → TaskHistoryModule                                                  exports TaskCascadeService
StatusesModule     → RealtimeModule, ProjectAccessModule, TaskCascadeModule              exports StatusesService
LabelsModule       → RealtimeModule, ProjectAccessModule                                 exports LabelsService
ProjectsModule     → RealtimeModule, AuditModule, ProjectAccessModule, StatusesModule,
                     LabelsModule, TaskCascadeModule                exports ProjectsService, ProjectGuestsService
TasksModule        → RealtimeModule, ProjectAccessModule, ProjectsModule, StatusesModule,
                     LabelsModule, TaskHistoryModule                                     exports TasksService
TaskCommentsModule → RealtimeModule, ProjectAccessModule, TasksModule                    exports TaskCommentsService
TaskFeedModule     → ProjectAccessModule, UsersModule, TasksModule, StatusesModule, LabelsModule,
                     TaskHistoryModule, TaskCommentsModule
MembersModule      → RealtimeModule, AuditModule, ProjectsModule, TaskCascadeModule      exports MembersService
WorkspacesModule   → RealtimeModule, AuditModule, UsersModule, MembersModule, ProjectsModule
InvitesModule      → AuditModule, MembersModule
PasswordResetModule: unchanged (it already imports UsersModule)
```

No edge leads back: statuses, labels and cascade import no tracker feature module but the leaves;
projects imports statuses and labels, never tasks; tasks imports projects; comments and feed import
tasks, tasks imports neither; members imports projects, projects imports no workspaces module
(`WorkspaceAccessModule` is global). `ProjectsModule`, `StatusesModule` and `TasksModule` drop
`TaskHistoryModule` where only `clearAssignee` needed it. No `forwardRef`. At file level: `members`
stops importing `@modules/workspaces/workspaces`, guests too, so the `projects` ↔ `workspaces`
indexes form no cycle. Checked by starting the server and by the e2e suite (it builds `AppModule`).

## 5. Tests

- Test first for every new public method: a unit spec over the shared fake
  (`tests/unit/<group>/…service.spec.ts`, like `workspace-access.service.spec.ts`), seen red, then
  committed with the code. The fake gains only what a spec needs (for example a `$queryRaw`
  assertion for `lock`).
- `ai/rules/testing.md`: the unit exception "a service without routes of its own" widens to "a
  method of a service that no route calls".
- The e2e and integration suites stay green without a change to an expectation: they cover project
  creation with copied statuses and labels, status deletion with moved tasks, card moves
  (`move.e2e`, the parallel move in `tasks.integration`), the feed, member role changes and removal,
  guests, workspace delete and transfer, invites.
- Isolation: no route changes; the existing `404` tests of every touched route stay green.

## 6. Commits

1. `docs: plan the owner services of the models` (this file).
2. `refactor: read and write statuses and labels only through their services` — S1–S5, L1–L4,
   constants out of `shared/constants`.
3. `refactor: move the task counter, the project lock and the project ids into ProjectsService` —
   P1–P4, G1, G2, and `MEMBER_NOT_FOUND_MESSAGE` into `workspaces/access`: members and workspaces
   now import `@modules/tracker/projects`, so guests may no longer import the `workspaces` index.
4. `refactor: add TaskCascadeService for the bulk task changes of other modules` — T1–T4.
5. `refactor: let the feed and the comments ask the owners of tasks, events and comments` — T5, T6,
   H1, C1.
6. `refactor: change memberships only through MembersService` — M1–M7.
7. `refactor: check the user of a reset link through UsersService` — U1.
8. `docs: record who owns each model of the API` — the rule in `architecture.md` («Data access»),
   the record `ai/decisions/2026-12-11-model-owner-services.md` with the cascade cases, the owners
   table in `ai/map/api.md`, the `testing.md` line, the index of decisions.

## 7. Verification

- `pnpm format:check`, `lint`, `lint:css`, `build`, `typecheck`, `test`; `test:integration` of the
  API on a throwaway Postgres and Redis.
- Done-when greps: `shared/constants` has no label or status file; `prisma.<model>` /
  `transaction.<model>` of every service names only its own models; one `$queryRaw` with
  `FOR UPDATE` in `src`, in `ProjectsService`.
- Manual API check on its own server, Postgres and Redis (`atrium-pg-my-618`,
  `atrium-redis-my-618`): create a project with `copyStatusesFrom` (and an unknown key: `400`), the
  board, create / update (labels, a foreign label: `400`, an unknown status: `400`) / move a task,
  delete a status with tasks (no `moveTo`: `400`, with it: `204`), delete a label, the feed,
  comments, change a role to guest and back, remove a member, remove a guest, transfer and delete a
  workspace, accept an invite, the admin reset link (unknown user: `404`); a stranger gets `404` on
  a project route.

## Out of scope

A repository layer (`scope.md`); internal events instead of direct calls (MY-574, MY-575); splitting
`TasksService` (MY-619).
