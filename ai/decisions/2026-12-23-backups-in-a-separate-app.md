# Backups are made by a separate Nest app

Date: 2026-12-23 · Status: accepted

## Context

The database had no backup. A backup is needed exactly when the API is broken, `pg_dump` is a binary
whose major must not be lower than the server's, and copies kept outside will have storage keys of
their own that the API has no use for.

## Decision

- `apps/backup` is a Nest app without HTTP, its own process and image, with its own small config,
  logger and queue setup: apps do not import each other.
- It is scheduled by BullMQ in the Redis of the API, so the admin screen shows and starts its jobs;
  only the names of the queue and the job are shared (`@atrium/shared`).
- It dumps as the database user of the API; a read-only role comes with the deployment.
- Its image takes the clients of `postgres:16-alpine`, the image of the server.
- A dump runs one at a time and a stalled one fails instead of running again.

## Consequences

- One more process to deploy and watch. Scheduled jobs of the API stay in its own worker (decision
  `bullmq-job-schedulers-over-nest-schedule`).
- With Redis down there are no backups: the schedule lives there.
- Rejected: a job of the API (stops with it, puts the client and the keys into its image); a ready
  backup container or cron with a script (not seen on the admin screen, its own schedule and logs).
