# API: simpler queue processors

**Goal:** MY-767. The processors of the maintenance and notify queues repeat their worker logging
and types, chain `.then` where `await` reads better, and keep inline strings and `{}`. Behavior
stays the same: a refactor, no spec.

## Decisions

- The shared worker logging is two **functions** in `common/queue` (the orchestrator's choice,
  MY-767 «Решения»), not a base class: `@OnWorkerEvent` handlers of a parent class are not proven to
  fire from a child, and a function needs no proof. Each processor keeps its two decorated handlers;
  they forward to the functions.
- The notification queue lives in `activity/notifications/queue/` (MY-761).
- The task lists queue state strings (`'waiting'`, `'active'`, `'delayed'`) in the notification
  queue service: they are not in the code any more (MY-761 and the deduplication in `JobsService`
  replaced them), so there is nothing to name. Only the two empty `{}` remain.

## Changes (each a `refactor:` commit with its tests)

1. **Worker logging in one place.** `common/queue` gets `queue.types.ts` (`JobAttempt`) and, in
   `queue.utils.ts`, `logFailedJob(logger, job, error)` and `logWorkerError(logger, error)`. Their
   unit tests come first (red), in `tests/unit/queue.utils.spec.ts`. Both processors call them;
   `JobAttempt` of `maintenance.types.ts` and `NotifyJobAttempt` of `notifications.types.ts` are
   removed.
2. **Maintenance processor.** `JobName` becomes `MaintenanceJob`; `process` switches to private
   methods (`runCleanup`, `runForgottenTimersStop`, `runTrashPurge`), each an `await` of the service
   and the mapping, with no `.then`; the unknown-job text is `UNKNOWN_MAINTENANCE_JOB_MESSAGE` in
   `maintenance.constants.ts`. The notify processor's unknown-job text becomes
   `UNKNOWN_NOTIFY_JOB_MESSAGE` the same way.
3. **Notify job types.** `NotifyJobOf<Name>` = `Job<NotifyJobData[Name], void, Name>`, `NotifyJob`
   built from it; the keys of `NotifyJobData` are `[NOTIFICATION_TYPE.X]`, as in
   `realtime.types.ts`.
4. **Empty data.** `EMPTY_JOB_DATA` (`jobs.constants.ts`) for the manual run, `NO_NOTIFICATION_DATA`
   (`notifications.constants.ts`) for `notifyTaskAssigned`.

One `docs:` commit last: `ai/skills/scheduled-job.md` (processor template with private methods and
the shared logging), one line in `ai/skills/self-review.md` («no `.then` chains where `await`
works»), `ai/map/` only if a name it lists changed, and this plan's line in `plans/README.md`.

## Verification

The processor, queue and listener specs stay green with the same count or more; the new utility
tests are seen red first. By hand on my own Postgres and Redis: a notification arrives in the list,
a maintenance job runs from `POST /admin/jobs/:name/run` and shows its result, a failing job logs
once through the shared logger, curl errors (401, 404, 409). `test:integration`, then `pnpm verify`
once, last.
