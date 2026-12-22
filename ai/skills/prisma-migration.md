---
name: prisma-migration
description: Change the database schema through a Prisma migration, from the model to a migration checked on data. Use when a task says "change the schema", "add a field", "new table", "new enum value" or "migration".
---

# Change the schema with a Prisma migration

What must hold: `ai/rules/database.md`; the format of a model: `ai/rules/architecture/api.md` (Data
access); why Prisma: decision `prisma-orm`. The models are in `apps/api/prisma/models/<group>/`, the
migrations in `apps/api/prisma/migrations/`. Every `prisma <command>` below runs as
`pnpm --filter @atrium/api exec prisma <command>` with the `DATABASE_URL` of the throwaway database
set in the shell, where it wins over `apps/api/.env` (`apps/api/README.md`).

1. **Plan the steps.** Say in the plan what the change does to the rows that exist. A destructive
   change (the list in the rule) is expand and backfill in this task and the contract in a task of
   its own, taken after this branch is merged and no code reads the old shape: propose that task to
   the author in the report. A backfill that SQL cannot compute (it needs the code of the app) is a
   console script, a pattern the API does not have yet: agree it with the author in the plan.
2. **A throwaway database with rows.** Start the Postgres and Redis containers of
   `ai/rules/testing/manual-api-check.md`: their own names and ports, never the author's database.
   Before the model changes: `prisma migrate deploy`, `pnpm build`, start the API on the containers,
   register a user, create a workspace and press the «sample project» button
   (`POST /api/v1/workspaces/<id>/projects/sample`): its labels and tasks are rows for the new
   migration. What the migration touches and the sample lacks, it needs for itself: insert those
   rows by SQL on the throwaway database. The migration then meets rows, not empty tables.
3. **The test, then the model.** The integration spec of the feature that needs the new shape comes
   first and fails (`ai/rules/testing/`). Then edit `prisma/models/<group>/<model>.prisma`, or add a
   file for a new model with its relation on both sides. An enum that `packages/shared` mirrors
   (`NOTIFICATION_TYPE`) changes there too, with its schema spec. A new model or relation updates
   the fake Prisma (`tests/support/fake-prisma/`): the config in `schema/`, the row in `store.ts`, a
   delegate in `index.ts`, one row per relation in `cascade.ts` with its `onDelete`; a model it
   should not hold goes into the list of `cascade.spec.ts`, which fails until one of the two is
   done.
4. **Create the migration, do not apply it.** `prisma migrate dev --create-only --name <name>`, the
   name by the rule. A migration whose SQL is written by hand starts the same way, so its folder
   carries the real time; a folder is never made by hand. Read the whole `migration.sql`:
   - a `DROP` of a column, a table or a type is destructive: back to step 1. Prisma writes a rename
     as a drop and an add, which loses the data, and removes an enum value by recreating its type;
   - an `ADD COLUMN` with `NOT NULL` and no `DEFAULT` fails on a table with rows: write the order of
     the rule into this SQL;
   - the foreign keys come with the indexes and the `ON DELETE` the rule asks for;
   - a value added with `ALTER TYPE ... ADD VALUE` is used only from the next migration on: a
     migration file runs as one transaction, and PostgreSQL refuses the value before it commits;
   - what Prisma cannot express (a partial index, a `CHECK`, a trigger) is written into this file by
     hand, and the model declares as much of it as Prisma can, so the drift check of step 6 stays
     empty.
5. **The backfill** goes into the migration as SQL after the expand (`INSERT ... SELECT`, `UPDATE`),
   like `create_task_watchers`: only the rows the new shape covers, filtered by the same access the
   code applies, correct on any data. A script backfill (step 1) has run on every database before
   the contract task starts.
6. **Run it on data, then on nothing.** `prisma migrate dev` applies the file to the database with
   rows. A failure here is what the step is for: fix the SQL, start a new container and repeat from
   step 2. Then `prisma migrate reset --force` (the throwaway database only) replays every migration
   on an empty database. Last, the schema and the migrations agree when this exits with `0`:
   `prisma migrate diff --from-config-datasource --to-schema prisma --exit-code`.
7. **The client and the tests.** `prisma generate`: the `migrate dev` of Prisma 7 does not run it.
   Then the checks of `AGENTS.md` and `test:integration` on the throwaway database
   (`apps/api/README.md`): the spec of step 3 passes.
8. **Commit and docs.** The model and its migration go into the `feat:` or `fix:` commit with the
   code and the tests that need them. After a rebase onto a `main` that got a migration of its own,
   repeat step 6 on a new container. The map of models (`ai/map/api/models.md`) changes when a model
   is added or removed or changes its owner. Stop the containers.
9. **Report** which migrations ran on the database with rows and on the empty one, the drift check,
   the integration run and the contract task, if there is one.
