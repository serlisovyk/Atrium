# Prisma as the ORM

Date: 2026-12-04 · Status: partly superseded by 2026-12-14-repository-per-model-access-leaf.md

## Context

The API keeps its data in PostgreSQL: users, workspaces, tasks, planner blocks, documents, messages.
The thesis guidelines ask for the database structure to be described. The design spec fixes
PostgreSQL with Prisma 7 as the author's choice and names no alternative.

## Decision

- PostgreSQL is the only database; the API reaches it through Prisma 7 with the `pg` driver adapter.
- The schema lives in `apps/api/prisma/`, and it changes only through migrations committed to the
  repo.
- One `PrismaService` in `src/db/` owns the client; the queries are written in a repository per
  model (`repository-per-model-access-leaf`, `ai/rules/architecture/`); that record replaces the
  point "services query through it directly, without a repository layer".

## Consequences

- The Prisma schema is the single description of the database structure.
- A schema change is a migration in the same change as the code that needs it
  (`ai/rules/definition-of-done.md`).
- Tests that need a real database are integration tests against PostgreSQL in Docker; unit tests
  replace `PrismaService` with a stub (`ai/rules/testing/`).
- A second ORM or a query builder next to Prisma is out of scope (`ai/rules/scope.md`): two ways to
  reach the same tables. Replacing Prisma needs the author's explicit ask and a new record.
