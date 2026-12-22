# API tests: fake Prisma on an engine, cascades from the schema, types from Prisma

**Goal:** MY-780. `tests/support/fake-prisma` (the in-memory `PrismaService` of the unit and e2e
project) is four files of 169 to 553 lines, and its cascades are written twice (`removeTasks`
against `task.onDelete`, `removeProjects` against `project.onDelete`) and disagree with the schema:
a task delete keeps the watchers, a project delete through `removeProjects` keeps the guests,
notifications and saved items have no cascade at all. The row types are written by hand and lag
behind the schema (`StoredNotification` lacks `type`, `data`, `actorId`, `taskId`). The fake becomes
a small engine plus declarations, and one table of cascades that a test compares with the `.prisma`
files.

## Counts before

| Suite                                        | Test Files | Tests |
| -------------------------------------------- | ---------- | ----- |
| `pnpm --filter @atrium/api test` (unit, e2e) | 254        | 3173  |

fake-prisma before: `index.ts` 624 lines, `model.ts` 176, `query.ts` 259, `types.ts` 283. Only the
new tests may add to the count.

## Author's answers (2026-12-21), final

- The cascade test parses `prisma/models/**/*.prisma` (the `@relation(... onDelete: ...)` fields)
  and compares them with `cascade.ts`; no `@prisma/internals`, no new dependency.
- The engine runs `Cascade` and `SetNull`; on `Restrict` and `NoAction` it throws the Prisma foreign
  key error (`P2003`), as the database does.
- The test checks every relation of the schema whose two models are in the fake; the models outside
  the fake are an explicit list in the test, so a new model needs a decision.
  `NotificationPreference` (MY-595) is in that list.
- A test that leaned on a wrong cascade is fixed by the schema, not bent.

## Design

```
tests/support/fake-prisma/
  index.ts        `db`, `fakePrisma`, `resetFakePrisma`: assembles the delegates, the raw methods, the transaction
  store.ts        `db`: one table per model, typed by the generated Prisma model (no `as`)
  relations.ts    `RELATIONS`: name, kind (one / many), target model, key; `readRelation`
  cascade.ts      `CASCADE`: { parent, child, foreignKey, onDelete }, one row per relation of the schema
  transaction.ts  snapshot and restore of every table for `runTransaction`
  raw.ts          the two raw statements the code runs (rank update, timer delete)
  engine/         types, model (the delegate), where, select, order-by, data, errors, delete (the cascade runner)
  schema/         one config per model, by domain: identity, workspaces, projects, tasks, notifications, saved, audit
```

- A model config is `{ table, unique, generate, defaults, fields }`. The engine adds the fields of
  `generate` (`id`, `createdAt`, `updatedAt`) so a config no longer repeats `id: randomUUID()` and
  `createdAt: new Date()`.
- `relations.ts` replaces the hand-written `enrich` joins. A relation is resolved on demand, from a
  `select` (also inside `_count`), a `where` (`some` and nested to-one conditions) and an `orderBy`,
  so a nested read follows the same table as a flat one. A name that is not declared throws at once,
  naming the model and the relation. Only the relations the code and the tests use are declared; the
  throw says where to add one.
- `cascade.ts` replaces `removeTasks`, `removeProjects`, `removeTemplates` and the eight `onDelete`
  hooks. `engine/delete.ts` collects the rows a delete reaches (`Cascade`, recursively), the
  `SetNull` columns, and the rows that still reference a deleted row through `Restrict` or
  `NoAction` after the cascade: that is `P2003`, thrown before anything changes. Then it removes and
  nulls.
- Row types are the generated Prisma models (`User`, `Task`, ...); `Stored*` and `types.ts` go. A
  spec imports the model type from `@common/prisma/generated/client`. A seed fills the fields the
  model has (`updatedAt`, the new columns of a notification).
- `db` stays the name of the store (103 specs import it); `fakePrisma.db` is the client the services
  read.

## The test (`tests/unit/support/fake-prisma/cascade.spec.ts`)

1. **Table against schema.** `schema-relations.ts` reads every `.prisma` file under `prisma/models`,
   takes each `model X {` block and each field with `@relation(fields: [...] ... onDelete: ...)`,
   and gives `{ parent, child, foreignKey, onDelete }` with the model names in the fake's spelling
   (`taskTemplateLabel`). The relations with both models in the fake must equal `CASCADE`, as sets.
   A relation without an explicit `onDelete` fails the test (the schema states every action). Models
   in the schema that are neither in the fake nor in the `OUTSIDE_FAKE` list fail it; a name in the
   list that is not in the schema fails it.
2. **Behavior.** Deleting a task, a project, a workspace and a user removes the same rows the schema
   says: a task takes comments, events, time entries, timers, labels, links both ways, watchers,
   notifications, saved items and its subtasks; a project the guests, statuses, labels, sprints,
   templates and their labels, tasks and their rows, notifications and saved items of the project; a
   workspace the memberships (and their guest rows), invites, projects, notifications and clears
   `lastWorkspaceId`; a user the tokens, reset links, memberships, invites, timer, notifications,
   saved items, watchers and clears `assigneeId`, `deletedById`, `actorId`. A sprint delete sets
   `sprintId` to null. Deleting a status that a task uses (`NoAction`) and a user who created a task
   (`Restrict`) throw `P2003` and change nothing; deleting the project removes its statuses together
   with its tasks without an error.

Red first: the behavior half runs against the old fake before any engine code (watchers,
notifications and saved items survive a task delete; guests survive a project delete through the old
helper; the two `P2003` cases do not throw). The table half is red until `cascade.ts` exists.

## Steps

1. `refactor:` the store typed by the generated models; the `Stored*` types and `types.ts` go; the
   seeds and specs import the Prisma types (the engine is untouched).
2. `feat:` engine, schema configs, relations, cascade table, transaction and raw split out of the
   old files; the cascade test with the schema parser; the old `model.ts`, `query.ts`, `onDelete`
   hooks go. An e2e that leaned on a wrong cascade is fixed by the schema.
3. `docs:` `ai/rules/testing/structure-and-mocking.md` (new model: config in `schema/` and a row in
   `cascade.ts`, `relations.ts` for a relation a query reads), `ai/skills/prisma-migration.md` (step
   3 and the cascade test), a line in `ai/skills/self-review.md`,
   `ai/rules/testing/tdd-and-kinds.md` and `ai/map/api/` where they name the layout.

## Verification

- `Test Files` / `Tests`: the new spec only adds to the table above.
- No file of `tests/support/fake-prisma` over ~300 lines (`wc -l`); no `as` and no comment in the
  diff.
- The review grep (comments, `as`, `eslint-disable`) over the diff, then `pnpm verify` once. No
  container is needed: the fake belongs to the unit and e2e project only.

## As built

- Counts after: unit and e2e 255 files / 3185 tests (3173 before and the 12 of `cascade.spec.ts`: 8
  deletes, 4 table checks).
- No e2e leaned on a wrong cascade, so no spec changed for it; the specs only changed their imports
  of the row types.
- Files of the fake: `index.ts` 52, `relations.ts` 87, `engine/model.ts` 181, `engine/where.ts` 156,
  the rest under 90.
- `Restrict` and `NoAction` both answer `P2003` when a row that references the deleted one survives
  the cascade of the same delete; a project delete removes its statuses together with its tasks
  without an error.
