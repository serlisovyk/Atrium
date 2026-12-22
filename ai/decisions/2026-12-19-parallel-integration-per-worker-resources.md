# Integration specs run in parallel on a database and a Redis database per worker

Date: 2026-12-19 · Status: accepted

## Context

The integration suite ran its files one at a time: every file raises `AppModule` for about 2.7 s, so
most of the time went to start-up and the machine worked in one thread. The files shared one
database and one Redis, and the Socket.IO adapter joined the apps of every file into one cluster.

## Decision

- The `globalSetup` of the `integration` project migrates the database of `DATABASE_URL` once (the
  template) and creates a database per worker with `CREATE DATABASE <name>_w<n> TEMPLATE <name>`,
  dropped and recreated if a previous run left it; its teardown drops them. A worker finds its
  database by `VITEST_POOL_ID`.
- The Redis database number is the worker number (`/1` to `/15`), so BullMQ queues, rate limits and
  the adapter need no key prefix. The adapter's channel key carries the database number, because
  pub/sub is shared by every Redis database.
- Four workers: Postgres and Redis are shared, and several agents run the suite at once.
- `DATABASE_URL` stays the one input for people, agents and CI.

## Consequences

- A test touches only its own rows and keys; nothing in it may rely on running alone.
- At most 15 workers (Redis has 16 databases); the Postgres user needs `CREATEDB`.
- Rejected: key prefixes per worker (every queue, counter and test helper would carry one); a
  Postgres schema per worker (the migrations and raw SQL assume `public`); staying sequential (390 s
  of mostly start-up).
