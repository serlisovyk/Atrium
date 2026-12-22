# Velocity and burndown of sprints

**Goal:** MY-528: `GET .../sprints/velocity` and `GET .../sprints/:id/burndown`. Behavior is in
`../specs/2026-12-11-sprint-charts-api.md`.

**Decisions:** `sprints-inside-the-project`, `task-history-apart-from-audit`,
`model-owner-services`, `api-subfeatures-in-the-parent-folder`, `zod-schemas-in-shared-package`.

## Choices made in this plan (nothing was left "to decide in the plan")

- **Where it lives.** A sub-feature `sprints/charts` with its own `SprintChartsModule`, controller
  and service, so `SprintsService` does not grow. It imports `SprintsModule`, `TasksModule` and
  `TaskHistoryModule`, like the feed. The owners get one read method each: `SprintsService`
  (`findOne`, `findCompleted`), `TasksReadService` (tasks of a sprint with their current points,
  sprint and status category), `TaskHistoryService` (the ids of tasks that ever were in a sprint,
  the events of tasks).
- **Reading the past backwards.** A `created` event has no values, so the start of a task cannot be
  replayed forward. The service takes the current state of each task that is or was in the sprint
  and undoes its events (`created`, `points_changed`, `sprint_changed`, `status_changed`) from the
  newest: each step gives the state just before it. A pure function (`toBurndownDays`) turns these
  timelines into days; it is unit tested.
- **Candidates.** The tasks in the sprint now, plus the tasks with a `sprint_changed` event whose
  `before` or `after` names the sprint (a JSON path filter; the fake Prisma learns `path` +
  `equals`).
- **Time zone.** A query parameter `timeZone` (IANA, default `UTC`), checked by
  `Intl.DateTimeFormat`; an event is put on a day with `Intl.DateTimeFormat` in that zone. The
  filters' `today` is a date and cannot place instants.
- **Done.** `remaining` excludes the `done` category only, like `completedPoints`, so the last day
  of a completed sprint agrees with the stored number. A canceled task stays in `remaining`.
- **Completion.** The tasks the completion moves out carry events written a few milliseconds before
  the sprint row's `updatedAt` (a completed sprint is never edited again). A `sprint_changed` event
  that takes a task out of the sprint within `SPRINT_COMPLETION_WINDOW_MS` of it is skipped when
  sampling a completed sprint, so the sprint does not end at 0 because its open tasks left; other
  events there still count. No new column.
- **Not found vs state.** A planned sprint answers `409` with the existing `SPRINT_STATE` code; no
  new code.
- **No role check, no `sprintsEnabled` check:** reads, like the sprint list.

## Changes

- `packages/shared`: sprints topic gets `velocityResponseSchema`, `burndownQuerySchema`,
  `burndownResponseSchema`, their types and constants (`SPRINT_VELOCITY_MAX`,
  `SPRINT_BURNDOWN_DAYS_MAX`, `TIME_ZONE_DEFAULT`).
- **Day cap.** A sprint can have any dates, so the burndown lists at most `SPRINT_BURNDOWN_DAYS_MAX`
  (366) days.
- `apps/api`: `sprints/charts` (module, controller, service, dto, swagger, utils, types, constants);
  the three owner read methods; the fake Prisma `path` filter.
- Docs: `README.md` (endpoints), `ai/map/api/folders.md`.

## Commits (each with its test, written first and seen red)

1. `docs:` this plan and the spec.
2. `feat:` the shared schemas, the owners' read methods, velocity and burndown with their unit, e2e
   and integration tests (one commit: both routes share the controller, the service and the
   schemas).
3. `docs:` README and map.

## Verification

The six checks, the integration test on `atrium-pg-my-528` (15528) and `atrium-redis-my-528`
(16528), and the Manual API check on port 3528: a completed "Sprint 1" (13 / 8) and its burndown, a
time-zone shift, and the error cases.
