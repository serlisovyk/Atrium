# The health check queries the database and Redis

Date: 2026-12-08 · Status: accepted

## Context

`2026-12-04-health-checks-database.md` made the health check query the database and said that a new
dependency the API cannot serve without adds its check in the same change. Redis is now one: without
it the Socket.IO gateway (`2026-12-08-socket-io-with-redis-adapter.md`) cannot start or share rooms.

## Decision

- `RedisService.isUp()` sends `PING` and returns `false` when it fails or times out; it never throws.
  The client connects on first use and gives up after a short timeout, so a dead Redis does not hang the
  probe.
- `SystemService.health()` checks the database and Redis in parallel and answers `200` only when both are
  up. Otherwise `503` `SERVICE_UNAVAILABLE` in the error envelope: the message names the database when it
  is down, and Redis otherwise.
- Everything else of the earlier record stays: no terminus, no version or connection details for an
  anonymous caller, any other fault is the filter's `500`.

## Consequences

- The web app shows `API: unavailable` while Redis is down too.
- Every call of the endpoint is one query and one `PING`; a probe polls it, the app never does.
- A new dependency the API cannot serve without adds its check to `health()` in the same change.
