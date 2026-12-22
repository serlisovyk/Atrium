---
name: scheduled-job
description: Add a repeating background job to a BullMQ queue of the API. Use when a task says "nightly", "scheduled" or "cleanup job".
---

# Add a scheduled job

Why and the conventions: decision `bullmq-job-schedulers-over-nest-schedule`. The pattern to copy:
`modules/platform/maintenance/` (`cleanup-expired`, `stop-forgotten-timers`, `trash-purge`,
`remove-abandoned-uploads`), the connection and defaults in `common/queue/`.

1. **The work is a method of the owner service**, never in the processor: `removeExpired()` on the
   service of the model's owner module (a `deleteExpired` repository method behind it, `new Date()`
   passed in), returning the number of rows. Test it first over the fake Prisma: only what is due
   goes; live rows and other users' rows stay.
2. **Name the job** in `<area>.constants.ts` (`MAINTENANCE_JOB`), a verb phrase in kebab-case, and
   its cron pattern in UTC in `MAINTENANCE_PATTERN` (the nightly jobs share `NIGHTLY_PATTERN`). A
   job of the same kind goes to the existing queue; a new area gets a queue of its own.
3. **The area service** (`MaintenanceService`) calls the owner services and writes one log line with
   the counts. The processor only switches on `job.name` and returns one private method per job
   (`return this.runCleanup()`); the method `await`s the area service and maps the counts to a
   `JobResult` (`summary`, `counts`: the rule in `ai/rules/api.md`, shown by `GET /admin/jobs`),
   never a `.then` chain. An unknown name rejects with a message constant. The two `@OnWorkerEvent`
   handlers (`failed`, `error`) only forward to `logFailedJob` and `logWorkerError` of
   `common/queue`: the logging is written once.
4. **Register the schedule** with `upsertJobScheduler(name, { pattern, tz: 'UTC' }, { name })` in
   the schedule service on bootstrap, in the background (`void this.register()`), so a dead Redis
   does not stop the start. The service loops over the jobs and reads each pattern: nothing else
   changes. A job of a queue in `JOB_QUEUE_NAMES` (`modules/jobs`) shows in the admin list by
   itself; a new queue is one line there.
5. **Wire the module in two parts**: the service and the owner modules it imports
   (`MaintenanceTasksModule`), and the queue part (`registerQueue`, processor, schedule service)
   which imports the first. A console script builds its context from the first part only, so it
   starts no worker and never waits for Redis.
6. **Tests.** Unit: the owner method, the area service (counts, log line), the processor (dispatch,
   unknown job). Build the app with `withoutQueues` (done by the shared helpers). An integration
   spec on Redis uses its own random `queue.prefix`, registers twice and expects one scheduler per
   job, adds the job to the queue and waits for the worker's effect (`vi.waitFor`); it deletes its
   keys afterwards.
7. **By hand.** `pnpm --filter @atrium/api maintenance:run` on rows aged with SQL; after a start and
   a restart of the API, `redis-cli keys '<prefix>:*'` shows one scheduler per job.
