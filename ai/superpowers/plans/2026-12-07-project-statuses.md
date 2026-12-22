# Project statuses

**Goal:** MY-497: the `statuses` table, the default set and copying at project creation, and the
endpoints of a project's statuses. Behavior: the spec of the same name.

**Decisions:** follows `own-fractional-ranks` (the rank column, `rankBetween`, `initialRanks`),
`zod-schemas-in-shared-package`, `prisma-orm`, `api-layout-after-swoosh`. New record in this change:
statuses with categories (`2026-12-07-statuses-with-categories`).

## Choices made in this plan

- **Author's decisions** (issue, 2026-12-07): the five categories; the six default statuses, Review
  `started`; copying with `copyStatusesFrom: <key>`, archived sources included; the palette keys;
  reorder by `PATCH .../position { afterId }`, `null` first, the server computes the rank;
  `DELETE ...?moveTo=`, optional until tasks exist; the invariant with `409` `STATUS_REQUIRED`; a
  module `statuses`, only the default set and the copy in `projects`.
- **Colour and category are Prisma enums** (`STATUS_COLOR`, `STATUS_CATEGORY`), values equal to the
  shared constants: the database refuses anything else and the row types match the zod types with no
  cast. A new colour is a migration.
- **Rank.** `rank text COLLATE "C"` set in the migration SQL, ordered `rank, id` (the tie-break the
  decision asks for). A new status goes last: `rankBetween(lastRank, null)`. A move: the neighbours
  are the status `afterId` and the next one without the moved status; `rankBetween` between them. If
  the neighbours' ranks are equal (two clients inserted into the same gap) the whole project is
  renumbered with `initialRanks` in the wanted order instead of answering `500`.
- **Unknown reference in a body or query** (`copyStatusesFrom`, `afterId`, `moveTo`) is `400` with
  the field code `INVALID`, not `404`: the route's own resource exists, so a `404` would read as a
  missing project or status. A status id in the path that is not in the project is `404`.
- **Invariant** is checked with two counts inside the transaction (others open, others done; the
  changed status counts with its new category). Two admins deleting the last two `done` statuses at
  the same instant could both pass; no lock is added, the cost is a project the next request
  repairs.
- **Project lookup.** `statuses` reads through `ProjectsService.findVisible(context, userId, key)`
  (who sees a project, guests added to it included) and writes through `findForWrite` (the same, and
  `409` `PROJECT_ARCHIVED` for an archived project), both from MY-492. `statuses` imports
  `ProjectsModule`; `projects` does not import `statuses`: the default set and the copy are plain
  Prisma calls in the creation transaction.
- **Migration backfill.** The migration also inserts the default set for every project that exists
  when it runs, so no project is left without statuses (it was checked on a database with projects
  in it).
- **Not exposed:** the rank. **Not added:** audit events, a status limit, unique names.

## Layout

- `packages/shared/src/statuses/`: `constants` (`STATUS_CATEGORY`, `STATUS_CATEGORIES`,
  `OPEN_STATUS_CATEGORIES`, `STATUS_COLOR`, `STATUS_COLORS`, name length), `schemas`
  (`statusSchema`, `statusParamsSchema`, `createStatusRequestSchema`, `updateStatusRequestSchema`,
  `statusPositionRequestSchema`, `deleteStatusQuerySchema`, `statusResponseSchema`,
  `statusesResponseSchema`), `types`; `copyStatusesFrom` added to `createProjectRequestSchema`;
  `STATUS_REQUIRED` appended to `ERROR_CODE`.
- `apps/api/prisma/models/status.prisma`, the relation in `project.prisma`, one migration
  `create_statuses`.
- `apps/api/src/modules/statuses/`: module, controller, service, dto, swagger, constants, types,
  utils. `projects`: the default set constant, the creation code. `shared/`: `STATUS_ORDER` and
  `withInitialRanks`, which both modules use. The move is a pure `planMove` in `statuses` (a rank
  for the moved status, and the renumbered others when the neighbours tie).
- Tests: the fake Prisma gets a `status` model (deleted with its project and workspace);
  `tests/e2e/statuses/`, `tests/e2e/projects/` additions,
  `tests/integration/statuses.integration.spec.ts`.
- Docs: README (feature line, endpoints), `ai/map/api.md`, `ai/map/packages.md`, the error codes in
  `ai/rules/api.md`, the decision record and its index line.

## Tasks

Commits on `my-497-project-statuses`; each with its tests, the whole suite green.

1. `docs:` this spec and plan.
2. `feat:` the shared contract: constants, schemas, `copyStatusesFrom`, the two error codes, with
   unit tests.
3. `feat:` the model and migration, the default set and the copy at project creation, and `GET` of
   the statuses.
4. `feat:` create, edit and delete with the invariant and the archived check.
5. `feat:` reorder.
6. `docs:` README, maps, rules, the decision record.

## Verification

The six checks of `AGENTS.md`; integration tests on my own container (`atrium-pg-my-497`, port
55640); a manual curl pass on port 3640: the six defaults, copy (archived source too, unknown and
foreign key), create, edit, reorder to first, middle and last, delete with and without `moveTo`,
`STATUS_REQUIRED` on the last `done` and the last open one, `409` on an archived project, `400`,
`401`, `403` for a member, `404` for a stranger, a guest not added to the project, a foreign
workspace and a foreign status.
