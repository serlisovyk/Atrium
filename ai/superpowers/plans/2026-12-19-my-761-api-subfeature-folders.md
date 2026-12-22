# Sub-features of the API in their own folders

**Goal:** MY-761. A move, no spec: every route, guard, response and the order of the modules stays.
A sub-feature with its own route or provider gets a folder with an `index.ts`; a controller that
holds one endpoint of its tag is folded into the tag's controller.

## Author's answers (2026-12-19, final)

- No open questions. Where the analytics utils go (step 5) is decided here, by size.

## Decisions of the plan

- **Analytics utils:** `project-workload.utils.ts` (116 lines) joins `project-analytics.utils.ts`
  (97): 213 lines, under the 300 of `files-and-names.md`, one feature, one file. Its spec joins
  `project-analytics.utils.spec.ts`.
- **Notifications queue:** the task speaks of a `notifications-queue.module`, but the code has none:
  the queue service, the dispatch service and the processor are providers of `NotificationsModule`.
  A module of its own would need `NotificationsService` from the module that needs the queue service
  (a cycle), so the folder `notifications/queue/` keeps the three providers registered in
  `NotificationsModule` (decision `api-subfeatures-in-the-parent-folder`: the Nest module graph does
  not change with a move). Its `index.ts` exports what the module, the listeners and the tests
  import; `notifications/index.ts` loses `NotificationsQueueService` (a feature's index does not
  re-export its sub-features).
- **Invite link:** `invites/invite-link/` keeps its `InviteLinkController` and `InviteLinkService`,
  still providers of `InvitesModule`; it imports the parent's repository, utils, constants and
  swagger relatively, as the other sub-features do.
- **Workspace audit:** `listAudit` is already a method of `WorkspacesService`; the route becomes a
  method of `WorkspacesController` (same tag, guard and path), `workspace-audit.controller.ts` goes.
- **Sample project:** `tracker/sample-project/` → `tracker/projects/sample/`. `SampleProjectModule`
  stays a module of its own (it imports `ProjectsModule`, which must not import it back);
  `TrackerModule` imports it from `@modules/tracker/projects/sample` at the same place in its list,
  so the order of the routes holds.
- **Task templates:** `tracker/task-templates/` → `tracker/tasks/templates/`, `TaskTemplatesModule`
  unchanged. The realtime listener and `TrackerModule` import the new path. `time-entries` and
  `task-timers` stay in `tracker/`: `tasks.module` imports them, so inside `tasks` they would make a
  runtime cycle; the reason goes into the map.
- **Board and my tasks:** `board/board.dto.ts`, `board/board.swagger.ts`, `my/my-tasks.dto.ts`,
  `my/my-tasks.swagger.ts`; `tasks.dto.ts` and `tasks.swagger.ts` lose them. The tag decorator
  `TasksTagDocs` stays in `tasks.swagger.ts`.
- **`ACTIVE_TASK`:** `tasks/active/active-task.constants.ts` owns it; `tasks.constants.ts` imports
  it from there and keeps no copy (`tasks.constants` re-exports nothing: what used it through
  `tasks.constants` imports `./active/active-task.constants` relatively).
- **Tests** move with their code: `task-templates` e2e/integration/unit under `tasks/templates`,
  `sample-project.utils.spec` under `unit/tracker/projects/`, the notification queue specs under
  `unit/activity/notifications/queue/`. The `api-affected` script has the old paths in its spec; it
  is updated with the move.

## Steps (each a commit, every one builds and passes the tests)

1. `docs:` this plan.
2. `refactor:` `invites/invite-link/`.
3. `refactor:` the workspace audit route into `WorkspacesController`.
4. `refactor:` `notifications/queue/`.
5. `refactor:` `tracker/projects/sample/`.
6. `refactor:` `findWorkload` into `ProjectAnalyticsService`, the utils merged.
7. `refactor:` `tracker/tasks/templates/` and the `api-affected` paths.
8. `refactor:` the dto and swagger of the board and of my tasks into their folders.
9. `refactor:` `ACTIVE_TASK` owned by `tasks/active/`.
10. `docs:` `architecture/api.md` (a sub-feature with its own route or provider is a folder; one
    entry point per tag is one controller when the endpoints are few), `api-modules.md`,
    `ai/map/api/folders/*`, `ai/skills/api-endpoint.md`, `ai/skills/self-review.md`, the plans
    index.

## Verification

API lint, typecheck and unit/e2e tests between commits; `pnpm verify` once, last; the integration
suite (`test:integration:affected`) on a throwaway Postgres (15710) and Redis (16710); the API on
port 3110 called by hand: an invite link (preview, accept), the workspace audit, the sample project,
the workload, task templates (list, create, a task from one), the board, my tasks and a notification
path, each with a `400`, `401`, `404` and a stranger's record.
