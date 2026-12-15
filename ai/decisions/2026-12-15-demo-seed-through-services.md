# The demo seed goes through the services, and only its past dates through its own repository

Date: 2026-12-15 · Status: superseded by 2026-12-15-demo-seed-moves-demo-dates-in-one-step.md

## Context

An empty database makes every manual check, screenshot and demonstration start with registering people, creating
workspaces, inviting and banning. A seed fills it. The data must look like what the API makes: item numbers, history and
audit events are written by service code, and a raw insert would skip them or drift from them.

## Decision

- `pnpm demo:seed` creates the data through the services of the modules, in an application context without an HTTP
  server (`NestFactory.createApplicationContext`). Where an owner service lacks a method, a narrow method is added to it;
  there are no raw Prisma inserts and no seed-only copy of the logic.
- The one direct write is `DemoDatesRepository` in the seed folder: it moves a date into the past (an expired invite),
  which no service can do. Dates of the audit log are not moved: it is append-only.
- Everything demo is marked: emails `@demo.test`, slugs `demo-…`, «Демо» in a name. `--reset` deletes only those, and the
  command refuses to run with `NODE_ENV=production`.
- One scenario file per area and a shared runner and registry: a module that adds data adds its scenario in its own task.
- Playwright keeps its own small fixtures, not the seed.

## Consequences

- A seed run is as slow as the services (one argon2 hash shared by all people keeps it short).
- A reset leaves the audit events of the deleted demo data in place; their accounts read as unknown.
- Rejected: SQL or Prisma inserts (fast, but numbers, history and audit would be written by a second code path); calling
  the HTTP API (rate limits, tokens and a running server for a console command); shifting dates of every table (only the
  invite needs it, and a general shifter would grow with each module).
