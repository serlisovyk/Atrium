# Architecture: the API

## API layers (`apps/api`)

A request flows one way: global filter and pipes → controller → zod validation → service → Prisma.
Each part has one job:

| Layer                                         | Owns                                                     | Must not                                            |
| --------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------- |
| `main.ts`                                     | the start: `setupApp`, `setupSocketAdapter`, the port    | hold routes or logic                                |
| `app.module.ts`                               | `ConfigModule`, the group and cross-cutting modules      | hold a feature's providers                          |
| `modules/<group>/<group>.module.ts`           | the list of the feature modules of the group             | hold controllers, providers, logic                  |
| `common/<name>/`                              | a NestJS module or filter and what only it uses          | know about a feature                                |
| `shared/`                                     | code without DI: `setup*`, constants, types, utils       | hold a module or a provider                         |
| `modules/<group>/<name>/<name>.module.ts`     | wiring the feature's controller and providers            | hold logic                                          |
| `modules/<group>/<name>/<name>.controller.ts` | routes: validated input in, the service's result out     | query the database; hold business logic             |
| `modules/<group>/<name>/<name>.service.ts`    | the feature logic and its Prisma queries                 | know about HTTP: request, response, status, headers |
| `modules/<group>/<name>/<name>.swagger.ts`    | the OpenAPI decorators of the routes (`<Name>HelloDocs`) | hold logic                                          |

- `common/` or `shared/` is decided by DI: a NestJS module or the filter goes to `common/<name>/`
  with everything that belongs to it, DI-free or not: `common/config` keeps the env schemas,
  `validateEnv` and `getEnv` beside its `ConfigModule`, `common/prisma` keeps
  `isUniqueConstraintError`, `common/jwt` keeps the lifetime and the algorithm of the access token.
  What several parts use without DI goes to `shared/`. `shared/` never imports `common/`, except
  `shared/setup`, which wires the app: `setupApp` registers the global filter.
- A module of `common/` that wraps a library's module takes its name and imports the library's under
  a `Nest` prefix: `ConfigModule` of `common/config` holds `NestConfigModule.forRoot(...)`, so
  `AppModule` lists modules and no options; `JwtModule` of `common/jwt` wraps `NestJwtModule` alike.
- A `get<Name>Config` function returns options and has no side effect; a `setup<Name>(app)` function
  changes the app and is the only kind that takes it.
- One feature, one folder: `src/modules/<group>/<name>/` (`src/modules/<name>/` for `system`, `audit`,
  `realtime`, `notifications`, `saved`). A file appears only when the module needs it.
- A controller is thin: it reads the validated input, calls the service and returns its result.
- A service that outgrows about 300 lines splits by scenario (reading, changing, the checks of related
  things), never by layer: `TasksReadService` and `BoardService` read, `TasksService` creates, changes and
  deletes, `TasksMoveService` moves, `TasksRelationsService` checks what a task points at. A helper two
  services need lives once, with its owner (`recordChanges` in `TaskHistoryService`), not in both.
- A service takes plain values (the user id, the validated body) and returns plain data. It signals a
  failure by throwing a NestJS HTTP exception (`NotFoundException`, `ConflictException`, …); it never
  sets a status or builds a response.
- A module uses another module only through what its `index.ts` exports: a service, or a decorator
  such as `Public` of `modules/identity/auth`; never through its controller. Who a person is in a workspace and
  which project they see is asked of the leaf modules `WorkspaceAccessModule` (`modules/workspaces/access`, global)
  and `ProjectAccessModule` (`modules/tracker/projects/access`) (decision `leaf-access-services`).
- Modules are imported explicitly: the features in their group module, the groups in `AppModule`; no
  auto-discovery.

## Data access

- The layers are controller → service → repository → `PrismaService`. A repository is a provider of the owner
  module, not exported, one per model, named after it (`users.repository.ts`, `UsersRepository`). It holds the
  Prisma queries only (the `*_SELECT` constants stay in `<module>.constants.ts`, the row types in
  `<module>.types.ts`), reads only `this.prisma.db`, and names a method by what
  the query means (`deleteOfUser`, `markRotated`), never a generic `findById` / `update` for everything. A service
  holds the access checks, the errors, the dates and the mapping into the response; it never reads `this.prisma.db`,
  and opens a transaction with `this.prisma.runTransaction`. A unique or not-found error passes through the
  repository; the service catches it. A leaf that reads or writes a model it does not own (`WorkspaceAccessService`
  reads `membership`, `TaskCascadeService` writes `task`) has its own repository with only those queries (decisions
  `repository-per-model-access-leaf`, `cascade-leaf-writes-own-repository`). ESLint enforces it: `this.prisma.db` in
  `apps/api/src/modules` outside a `*.repository.ts` is an error (`no-restricted-syntax`).
- Every model has one owner module (the table in `ai/map/api/models.md`). Another module reads or writes it only
  through a method of the owner's service. A relation filter and a nested `select` in a query of one's own model are fine; a nested
  write into another model is not (decision `transactions-through-run-transaction`).
- Writes that belong together run in one transaction: `this.prisma.runTransaction(async () => …)`. Models are
  reached only through `this.prisma.db` (the client of the open transaction, else the base one), so no method takes
  a client or a transaction as a parameter and nothing outside `PrismaService` calls `$transaction`. A nested
  `runTransaction` joins the open one. The callback awaits everything it starts: a promise left running after it
  would use the client of a closed transaction. A unique violation is caught outside it.
- Aggregates are computed in the database, not by loading rows into JavaScript.
- A deleted task stays in its table with `deletedAt` set, until it is deleted for good. Every query of tasks that selects
  them by anything but their ids includes `ACTIVE_TASK` (`{ deletedAt: null }`, the constants of the tasks module): the
  list, the board, a task by number, subtasks and their counts, the relation filters of other models (`task: { … }`,
  `from`, `to`) and the raw SQL (`deleted_at IS NULL`). A query that must also reach trashed tasks is named
  `…IncludingTrashed`. A module outside `tasks` imports the constant from `tasks/active`; no Prisma extension adds the
  filter (decision `soft-delete-with-an-explicit-filter`).
- A raw query (`$queryRaw` with `Prisma.sql`) longer than one statement line lives in `<name>.sql.ts` next
  to its owner service, as functions returning `Prisma.Sql` named after what they select
  (`selectCycleStats`); the service only runs it and maps the rows. A one-line statement
  (`ProjectsService.lock`) may stay inline. SQL aliases are whole words, never single letters.
- A list that matches nothing is not an error.
- The schema changes only through a Prisma migration committed to the repo.
- One model per file in `prisma/models/<name>.prisma`; `prisma/schema.prisma` holds only the
  generator and the datasource (`prisma.config.ts` points `schema` at the folder).
- Ids are `String @id @default(uuid(7)) @db.Uuid`.
- Every `DateTime` is `@db.Timestamptz(3)`: a moment in UTC with millisecond precision.
- Fields are camelCase and mapped with `@map` to snake_case columns; tables are plural snake_case
  (`@@map("users")`).
- Field groups are separated by a blank line: data, an optional reference (`lastWorkspaceId` beside
  `lastWorkspace`), the dates, the relations, then the indexes and `@@map`.
- An enum is named in `UPPER_SNAKE_CASE` like a constant (`WORKSPACE_ROLE`), mapped to a snake_case
  type (`@@map("workspace_role")`), and declared below the model that uses it, in the model's file.

## Internal events

- A service calls another service directly when it needs the answer, or when the effect must roll back with the change
  (the task history, the audit, a cascade write): inside the transaction. It emits an event when it only reports a fact
  that others may react to and needs no answer (the sockets, the notifications, later the planner).
- An event is a fact in the past tense, `<domain>.<action>` with a dot (`task.updated`); a socket event keeps its colon
  (`task:updated`). Its name is a `<NAME>_BUS_EVENT` constant in the source module's `*.constants.ts`, its payload an
  interface in `*.types.ts`, both exported through `index.ts`; never in `packages/shared`.
- The event is emitted after the commit, never inside `runTransaction`: `emit` when the listener sends at once,
  `emitAsync` (awaited) for `task.*`, whose listener reads before it sends, and for every event that revokes access
  (project, guest, member, workspace), so the rooms are gone before the response. A listener stays light: a heavy
  subscriber hands its work to a queue.
- The payload is plain data: the entity as the response gives it, the ids and counts the listener needs (`parentIds`,
  `movedSubtasks`), never a row or a client.
- A listener is a provider with `@OnEvent` in the consumer's `listeners/` folder (`realtime/listeners/`), one class per
  source area, in a module of its own that imports the owner modules (the owners cannot import the consumer). It takes
  what it needs from the payload or from an owner service, never from `this.prisma.db`. The bus catches and logs its
  error: no `try` / `catch` of its own, and the response does not change.
- `EventsModule` (`common/events`) wraps the library module like `ConfigModule` does; a service injects `EventEmitter2`.
- Only `modules/realtime` imports `RealtimeService` and `@modules/realtime` (ESLint `no-restricted-imports`): the root
  module that imports the listeners module is the only exception; a service sends a socket event, and cuts a user's
  sockets, by emitting an event.

## Configuration

- Env variables are validated at startup by `validateEnv` (`ConfigModule` of `common/config`); an
  invalid env stops the start with a message that names every offending variable, never its value.
- The env is one flat zod schema in `common/config/env.schema.ts` that checks the real variable names,
  so an error names what to set in `.env`; its `.transform` builds the camelCase object by domain
  (`app`, `database`). A new variable is a key in the schema and a line in the transform. Code reads
  it only through `getEnv(configService, 'database.url')`, never through `process.env`; the one
  exception is `apps/api/prisma.config.ts`, which the Prisma CLI loads outside the app. A flag derived
  from env (`app.isProduction`) is computed in the transform, never by comparing `nodeEnv` in the
  code that uses it.
- A value that differs per deployment (an address, a host, a URL) has no default in code: it is
  required in env and listed in `.env.sample`.
- Each variable's rule is written inline in the one `envSchema`; no part of it is extracted or
  exported for reuse.
- `.env.sample` lists every key with a description as its value; `.env*` stays out of git.

## Demo seed

- `pnpm demo:seed` (`apps/api/src/scripts/demo/`) fills an empty database with one story, through the services of the
  modules, never raw Prisma inserts: numbers, history and audit come from the same code as the API. It refuses to run
  with `NODE_ENV=production`; everything it creates is marked as test data (`@demo.test`, `demo-…`, «Демо»).
- A module that adds data extends the seed with its own scenario in its own task: one `<area>.scenario.ts`, registered in
  `demo.scenarios.ts` after the scenarios it builds on. The playbook is `ai/skills/demo-seed-scenario.md`.
- Where an owner service has no method the seed needs, add a narrow method to that service. Data with a past is written in
  virtual time (`DemoClock.at` before each step) and its dates are moved once, at the end, by `DemoDatesRepository`, the one
  exception to "through the services": it touches only the rows of the demo workspaces (decision
  `demo-seed-moves-demo-dates-in-one-step`).
