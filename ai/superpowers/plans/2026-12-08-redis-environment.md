# Redis environment

**Goal:** MY-506: Redis is part of every place the API runs: the dev compose stack, the integration
tests, CI and the manual API check, and `REDIS_URL` is a required, validated variable. No Redis
client and no health check yet. No spec: the only change in observable behavior is the startup
validation, described here.

**Decisions:** `health-checks-database` (Redis joins `health()` in the change that makes it
necessary, the Socket.IO gateway MY-507, not here). No new record: the author's answers below
(2026-12-08) are in the issue.

## Author's answers

1. Redis is a `redis:7-alpine` service in the same `docker-compose.dev.yml`, with a volume and a
   health check. `pnpm db:up` and `pnpm db:down` bring up and stop both; the scripts keep their
   names.
2. `REDIS_URL` is required (`z.url` with protocol `redis` or `rediss`, like `DATABASE_URL`): without
   it the API does not start. One mode of work, no "starts without real-time".
3. No Redis check in `/health` and no Redis client in this issue.

## Behavior

At startup `validateEnv` fails, naming `REDIS_URL` and never its value, when the variable is missing
or is not a `redis://` or `rediss://` URL (`http://` is rejected). The config gets `redis.url`.

## Changes

- `@shared/constants`: `REDIS_PROTOCOL_PATTERN = /^rediss?$/` next to `POSTGRES_PROTOCOL_PATTERN`.
- `env.schema.ts`: `REDIS_URL: z.url({ protocol: REDIS_PROTOCOL_PATTERN })`, mapped to
  `redis: { url }` (`AppEnv` is inferred, so `env.types.ts` stays).
- `docker-compose.dev.yml`: service `redis` (port `6379`, volume `redis-data`, `redis-cli ping`
  health check).
- `apps/api/.env.sample`: `REDIS_URL` with a description.
- Test env: `tests/support/setup-env.ts` stubs it; `setup-integration-env.ts` defaults it (`??=`);
  the unreachable-database case in `prisma.integration.spec.ts` builds its own source and gets it
  too; the Playwright config requires it with the other two.
- CI `integration` job: a `redis:7-alpine` service with a `redis-cli ping` health check and
  `REDIS_URL`.
- Docs: README (stack, env, Docker, integration and e2e commands, CI), `ai/map.md` (variable,
  compose), `ai/map/api.md` (integration script), `AGENTS.md` ("Manual API check", commands
  comment).

## Tests (first, seen red)

`tests/unit/validate-env.spec.ts`: the config carries `redis.url`; a missing `REDIS_URL` is named in
the message; `http://` and a non-URL are rejected; `redis://` and `rediss://` are accepted; the
value stays out of the message. The shared `REQUIRED` fixture gains `REDIS_URL`.

## Verification

The six checks of `AGENTS.md`; integration tests against throwaway Postgres and Redis containers
(`atrium-pg-my-506`, `atrium-redis-my-506`, ports in the 15xxx range); the manual check: the API
refuses to start without `REDIS_URL` and with a bad one (the error names the variable), starts with
a good one, `/health`, an authenticated endpoint and a `401` answer.
`docker compose -f docker-compose.dev.yml config` validates the compose file; the author's stack is
not touched.
