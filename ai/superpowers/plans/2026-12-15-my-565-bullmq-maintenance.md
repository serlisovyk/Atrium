# MY-565: BullMQ queues and the nightly maintenance

The first background jobs of the API: a `maintenance` queue with two nightly jobs. No endpoint
changes, so there is no spec. Why BullMQ schedulers and not `@nestjs/schedule`: decision
`bullmq-job-schedulers-over-nest-schedule` (written with this task).

## Author's answers (the issue, 2026-12-11 and 2026-12-15)

- Retention: an expired or revoked invite is deleted 30 days after its expiry or revocation; a
  password reset link that is expired or used is deleted at once (the history stays in the audit
  log); only expired refresh tokens.
- The worker runs in the API process; there is no `main.worker.ts`.
- `pnpm --filter @atrium/api maintenance:run` runs both jobs at once, without the queue (dev, demo).
- `stop-forgotten-timers`: a timer running longer than 12 hours is stopped, its time entry is
  exactly 12 hours from its start.
- Both jobs, `cleanup-expired` and `stop-forgotten-timers`, are in the queue `maintenance`, every
  night at 03:00 UTC.

## Changes

- Dependencies `@nestjs/bullmq` and `bullmq`; no new env variable.
- `common/queue/`: `QueueModule` wraps `BullModule.forRootAsync` (`getQueueConfig`). BullMQ gets its
  own ioredis connection built from `REDIS_URL` with `maxRetriesPerRequest: null`, not the shared
  `RedisService`. The key prefix is derived in the env transform (`queue.prefix`: `atrium`, and
  `atrium-test` when `NODE_ENV=test`), so a test never writes into the keys of a developer's Redis;
  a spec that needs a real queue overrides it with a random prefix. Default job options: 3 attempts,
  exponential backoff, `removeOnComplete` and `removeOnFail` with a count and an age.
- Owner services delete their own records (a repository method each, the service passes
  `new Date()`): `SessionsService.deleteExpired`, `InvitesService.deleteExpired` (exported by
  `InvitesModule`), `PasswordResetService.deleteExpired`; each returns the number of rows.
- `TaskTimersService.stopForgotten`: finds the timers started more than 12 hours ago, closes each in
  its own transaction through the existing `close` at `startedAt + 12 h` (entry of 720 minutes on
  the timer's day), then announces the stops with source `server` through the bus, as
  `closeInProject` does.
- `modules/maintenance/`: `MaintenanceTasksModule` (the owner modules and `MaintenanceService`) and
  `MaintenanceModule` (the queue, the processor and the schedule service on top of it);
  `MaintenanceService` (`cleanupExpired`, `stopForgottenTimers`, `runAll`; one log line with the
  counts), `MaintenanceProcessor` (a `WorkerHost`: dispatches by job name, logs a failed job with
  its error), `MaintenanceScheduleService` (registers both jobs with `upsertJobScheduler`, pattern
  `0 3 * * *`, `tz: 'UTC'`, in the background on bootstrap so a dead Redis does not stop the start;
  BullMQ reconnects by itself).
- `src/scripts/maintenance-run.ts` like `demo-seed.ts`: an application context, `run` with `try` /
  `catch` / `finally`, `void run()`; prints the report. The context is `MaintenanceRunModule`
  (`MaintenanceTasksModule` and the base modules), not `AppModule`: with the whole app the script
  would start a worker and hang on closing it when Redis is down.
- Tests: `tests/support` replaces the queue and the processor with a fake in every app builder (so
  `pnpm test` and the other integration specs never touch BullMQ); one integration spec builds the
  real thing on a random prefix.

## Tests (each seen failing first)

- Unit over the fake Prisma: each `deleteExpired` (only expired go; live rows and other users' rows
  stay; the invite 30-day window for expiry and for revocation; used and expired reset links),
  `stopForgotten` (12 hours entry, a timer under 12 hours untouched, events with source `server`),
  the processor dispatch, `toQueueConnection`, the env prefix.
- Integration on Redis and PostgreSQL: registering twice leaves one scheduler per job (and survives
  a second app start); a `cleanup-expired` job added to the queue is run by the worker and deletes
  expired rows only.

## Verification

The six checks, the API integration suite on a throwaway PostgreSQL and Redis, and by hand: the
schedulers in Redis after a start and a restart, `maintenance:run` on aged rows, Redis stopped under
a running API (it keeps running, `/health` reports Redis), a forgotten timer.

## Docs

`README.md` (queues, what is cleaned and when, the script), the API maps, the decision record and
its index line, and a short playbook `ai/skills/scheduled-job.md` (MY-568 and MY-569 repeat the
pattern).
