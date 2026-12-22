# Workload by person in the project analytics

**Goal:** MY-625: `GET .../projects/:key/analytics/workload`. Behavior is in
`../specs/2026-12-13-my-625-analytics-workload.md`.

**Decisions:** `model-owner-services`, `api-subfeatures-in-the-parent-folder`,
`time-is-kept-per-person-by-client-day`, `zod-schemas-in-shared-package`, `leaf-access-services`.

## The author's answers (2026-12-13, final)

- The per-person breakdown is seen only by the workspace `owner` and `admin`.
- A separate endpoint `GET .../projects/:key/analytics/workload`, next to the summary; `member` and
  `guest` get `404`, as for a hidden record.
- «Closed in the period» and «time logged in the period» use the period of the summary: the same
  `weeks` and `tz`.
- Tasks without an assignee are a separate row.
- Per assignee: open tasks, the sum of the estimates of open tasks, overdue, closed in the period,
  logged time in the period.

## Choices made in this plan

- **Where it lives:** the `projects/analytics` sub-feature of MY-624: a second route in
  `ProjectAnalyticsController`, its own `ProjectWorkloadService` (a scenario of its own, the summary
  service stays as it is) and its helpers in `project-workload.*` files of the same folder. No new
  module.
- **Query:** `projectAnalyticsQuerySchema` and `toRange` are reused; the response schema is new in
  `analytics/schemas`.
- **The `404` for `member` and `guest`** comes from `ProjectAccessService.findVisibleToEditor`,
  which owns the message of the hidden project: it throws it for a role outside the owner and the
  admin, before it reads the project, and else is `findVisible`. The route uses `@WorkspaceMember()`
  with no roles, because the roles of that decorator answer `403`. `isWorkspaceEditor(role)` is
  added to `modules/workspaces/access` (the owner and the admin, built from
  `WORKSPACE_EDITOR_ROLES`); `canSeeAllPeople` of the time report does the same and moves onto it
  after MY-680 lands (not touched here).
- **Aggregation, four queries and no loop over people:**
  `TasksStatsService.countByAssignee(projectId, range)` runs three `groupBy` on `assigneeId` in
  parallel (open with `_count` and `_sum` of the estimate, overdue, closed in the range) and merges
  them by assignee; `TimeEntriesService.sumByAuthor(projectId, from, to)` is one `groupBy` on
  `authorId`; `UsersService.findSummariesByIds` names everyone in one query. The service merges rows
  in `project-workload.utils`.
- **Closed in the period** reads `closedAt`, the field that decides «open» and «overdue», so one
  task is open or closed, never both. `closedAt` is an instant and the period is days in `tz`:
  `toDayStart(day, timeZone)` (a new helper in `@shared/utils`, with `toDayOf` and `addDays`)
  answers the instant of the start of a day in the zone; the range is
  `[start of from, start of to + 1 day)`.
- **Unassigned row apart from the people:** a task with no assignee is a `null` key of the same
  `groupBy`; the service takes it out of the list into `unassigned`, which cannot be confused with a
  removed account (`name: null`).
- **Indexes: none, no migration.** The `groupBy` filters read the project's tasks
  (`tasks (project_id, rank)`) and `tasks (assignee_id)`; the entries query reuses
  `time_entries (task_id, date)`.
- **Errors:** no new code: `400` from the query schema, `404` from the role check and from
  `findVisible`.

## Changes

- `packages/shared`: `projectWorkloadResponseSchema` and the row schemas in `analytics/schemas`,
  their types.
- `apps/api`: `toDayStart`; `TasksStatsService.countByAssignee`; `TimeEntriesService.sumByAuthor`;
  `isWorkspaceEditor`; `ProjectAccessService.findVisibleToEditor`; `ProjectWorkloadService`, its
  utils, the route and the Swagger docs.
- Docs: `README.md` (endpoint), `ai/map/api/folders.md`, `models.md` (the new readers), the plan and
  spec indexes.

## Commits (each with its test, written first and seen red)

1. `docs:` this plan and the spec.
2. `feat:` the owners' read methods (`countByAssignee`, `sumByAuthor`) and `toDayStart`, with unit
   tests.
3. `feat:` the shared schemas and the pure helpers of the workload (the period and its day range,
   the merge of the rows, their order) and `isWorkspaceEditor`.
4. `feat:` the service, the route, the e2e and integration tests.
5. `docs:` README, the map and the indexes.

## Verification

The six checks, the integration suite on `atrium-pg-my-625` (15482) and `atrium-redis-my-625`
(16482), and the Manual API check on port 3182: an owner, an admin, a member, a guest and an
outsider; a project with tasks of two people and unassigned ones, an overdue one, a closed one
inside and outside the period, entries of both authors; the numbers against a hand count, another
`tz`, `weeks=1`, and the errors (`weeks=0`, `tz=Nope/Zone`, no token, `404` for the member, the
guest and a foreign workspace).
