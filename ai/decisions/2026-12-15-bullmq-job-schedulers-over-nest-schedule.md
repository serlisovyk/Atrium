# Scheduled jobs are BullMQ job schedulers, run by a worker in the API process

Date: 2026-12-15 · Status: accepted

## Context

Expired refresh tokens, invites and reset links, and timers nobody stopped, pile up unless something
removes them at night; the trash cleanup, the planner and the notifications need background work
too. `@nestjs/schedule` fires a cron in every API instance, so two instances would run a job twice.
Redis is already a dependency (`rate-limits-in-redis-fail-open`).

## Decision

- A repeating job is a BullMQ job scheduler (`queue.upsertJobScheduler`), its schedule stored in
  Redis: a job runs once however many instances are up, and registering it on every start is
  idempotent. `@nestjs/schedule` is not used.
- The worker runs in the API process; there is no `main.worker.ts`. Heavier work can move to its own
  process later, the queue stays the same.
- BullMQ gets its own connection from `REDIS_URL` (`maxRetriesPerRequest: null` is required by
  workers), never `RedisService`, and its own key prefix (`atrium`, `atrium-test` when
  `NODE_ENV=test`). No new env variable.
- Conventions for every queue: a queue per area (`maintenance`), a job named after what it does, 3
  attempts with an exponential backoff, `removeOnFail` and `removeOnComplete` with a limit, a failed
  job logged with its error, a schedule in UTC. A job only calls services; each module deletes or
  changes its own data.
- The API starts when Redis is down: registration runs in the background and BullMQ reconnects.
- The nightly cleanup keeps an expired or revoked invite 30 days, deletes a used or expired reset
  link at once (the audit log keeps the history) and only an expired refresh token.

## Consequences

- A job is lost only with Redis data: a Redis without persistence forgets the schedules until the
  next API start.
- A long job delays the others of the queue (concurrency 1); a heavy job gets a queue of its own.
- Rejected: `@nestjs/schedule` (a run per instance, schedule in memory); a table of last runs with a
  lock (BullMQ does that); a separate worker process now (one more thing to deploy for two small
  jobs).
