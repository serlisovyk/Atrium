# The health check queries the database

Date: 2026-12-04 · Status: superseded by 2026-12-08-health-checks-database-and-redis.md

## Context

`GET /api/v1/health` tells the web app and a later deploy probe whether the API can serve. A process
that answers while its database is down cannot serve a single feature, so a check of the process
alone says too little. Prisma has no ping of its own, and `$connect()` with the `pg` adapter does not
touch the database, so a check means a raw query. `@nestjs/terminus` runs the same query but answers
in its own format, not in the error envelope.

## Decision

- `PrismaService.isDatabaseUp()` runs `SELECT 1` and returns `false` when it fails; it never throws.
- `SystemService.health()` answers `200` `{ status: 'ok', timestamp }` when the database is up and
  throws `ServiceUnavailableException`, so `503` `SERVICE_UNAVAILABLE` in the envelope, when it is
  down. Any other fault is the filter's `500`.
- No terminus: one query does not need a library.
- The answer stays minimal: no version, environment, host or connection details for an anonymous
  caller, and the `503` message says only that the database is unavailable.

## Consequences

- The web app shows `API: unavailable` while the database is down, not only while the process is.
- Every call of the endpoint is one query on the pool; a probe polls it, the app never does.
- A new dependency the API cannot serve without (Redis with the queues) adds its check to
  `health()` in the same change.
