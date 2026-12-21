# Architecture: the API

## API layers (`apps/api`)

A request flows one way: global filter and pipes → controller → zod validation → service → Prisma.
Each part has one job:

| Layer                                         | Owns                                                     | Must not                                            |
| --------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------- |
| `main.ts`                                     | the start: `setupApp`, `setupSocketAdapter`, the port    | hold routes or logic                                |
| `app.module.ts`                               | the `common` modules and the groups                      | hold a feature's providers                          |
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
  What several areas use without DI goes to `shared/`: `setup/`, `constants/`, `utils/` and `request-context/` (a
  middleware and an `AsyncLocalStorage`, no module). A constant or a util that one feature (or one group's base
  module, `sessions` of `identity`) uses lives there, not in `shared/`. `shared/` imports neither `common/` nor
  `modules/*`, except `shared/setup` (wires the app: `setupApp` registers the global filter) and `import type` of the bus map.
- A role constant names its set, not its job: `WORKSPACE_EDITOR_ROLES` (owner, admin) and `NON_GUEST_ROLES`
  (owner, admin, member) of `workspaces/access`. "Editor" means owner and admin only; a module never declares
  its own array of roles, it uses these.
- A module of `common/` that wraps a library's module takes its name and imports the library's under
  a `Nest` prefix: `ConfigModule` of `common/config` holds `NestConfigModule.forRoot(...)`, so
  `AppModule` lists modules and no options; `JwtModule` of `common/jwt` wraps `NestJwtModule` alike.
- A `get<Name>Config` function returns options and has no side effect; a `setup<Name>(app)` function
  changes the app, takes it and returns nothing (`main.ts` reads the port itself).
- One feature, one folder: `src/modules/<group>/<name>/`; the groups are `identity`, `workspaces`, `tracker`,
  `admin`, `activity` (`notifications`, `saved`) and `platform` (`system`, `audit`, `realtime`, `maintenance`); no
  module lies outside a group. A file appears only when the module needs it.
- A controller is thin: it reads the validated input, calls the service and returns its result: no branch, and no
  wrapping of the response (`{ workspace }`), which is the service's job.
- A part of a feature with its own route prefix or its own provider is a sub-feature: a folder of its own inside the feature,
  with an `index.ts` (`invites/invite-link/`, `notifications/queue/`, `projects/sample/`, `tasks/templates/`); its files keep
  their names and import the parent's files relatively. An endpoint that shares the tag, the guard and the module of a
  controller (`GET workspaces/:slug/audit` of `WorkspacesController`) is a method of it, not a controller of its own: one
  entry point per tag while its endpoints are few. A sub-feature whose move would close a runtime cycle stays outside
  (`time-entries` and `task-timers` are imported by `tasks.module`).
- A service over 300 lines splits by scenario (reading, changing, the checks of related things),
  never by layer; ESLint checks it (`max-lines`, `*.service.ts` and `*.utils.ts` in `apps/api/src`):
  `TasksReadService` and `BoardService` read, `TasksService` creates and changes, `TaskTrashService`
  trashes and restores, `TasksMoveService` moves, `TasksRelationsService` checks what a task points
  at. A helper of two services lives once with its owner (`recordChanges` in `TaskHistoryService`).
- A service takes plain values (the user id, the validated body) and returns plain data. Across a module border only
  values go (ids, plain data), never a Prisma `where` or `select`: the owner builds its query
  (`TaskCascadeService.clearAssigneeInProject(userId, projectId, actorId)`). It signals a
  failure by throwing a NestJS HTTP exception (`NotFoundException`, `ConflictException`, …); it never
  sets a status or builds a response.
- A module uses another module only through what its `index.ts` exports: a service, or a decorator
  such as `Public` of `modules/identity/auth`; never through its controller. Who a person is in a workspace and
  which project they see is asked of the leaf modules `WorkspaceAccessModule` (`modules/workspaces/access`, global)
  and `ProjectAccessModule` (`modules/tracker/projects/access`) (decision `leaf-access-services`).
- Modules are imported explicitly: the features in their group module, the groups in `AppModule` through their
  `index.ts`; no auto-discovery. A group module is `<Group>Module`; the one exception is `WorkspacesGroupModule`,
  because `WorkspacesModule` is the feature `workspaces/workspaces`.
- Every export of an `index.ts` is imported from outside its folder, in `src` or in the tests; an unused one is removed.

## Data access

- The layers are controller → service → repository → `PrismaService`. A repository is a provider of the owner
  module, not exported, one per module (`ai/rules/architecture/api-modules.md`: its name, its methods, its `select`). It
  holds the Prisma queries only, reads only `this.prisma.db`, and never takes a client. A service holds the access
  checks, the errors, the dates and the mapping into the response; it never reads `this.prisma.db`, and opens a
  transaction with `this.prisma.runTransaction`. A unique or not-found error passes through the repository; the
  service catches it. A leaf that reads or writes a model it does not own (`WorkspaceAccessService` reads
  `membership`, `TaskCascadeService` writes `task`) has its own repository with only those queries (decisions
  `repository-per-module-and-method-names-by-layer`, `cascade-leaf-writes-own-repository`). ESLint enforces it:
  `this.prisma.db` in `apps/api/src/modules` outside a `*.repository.ts` is an error (`no-restricted-syntax`), and so is
  a repository method without a data prefix or a service method with one (`api-modules.md`, "Names of methods").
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
- A raw query (`$queryRaw` with `Prisma.sql`), a one-line statement too (`lock`), lives in `<name>.sql.ts` next
  to its owner repository, as functions returning `Prisma.Sql` named after what they select
  (`selectCycleStats`); the repository only runs it and maps the rows. SQL aliases are whole words, never single
  letters. A fragment two modules share (`toRankValues`) lives in `shared/sql/<name>.sql.ts`.
- A list that matches nothing is not an error.
- Migrations, indexes, field order and the rules of queries: `ai/rules/database.md`.
- One model per file in `prisma/models/<group>/<name>.prisma` (`identity/`, `workspaces/`, `tracker/`, `tracker/tasks/`:
  the owner of `ai/map/api/models.md`; a model of no group in the root); `prisma/schema.prisma` holds only the generator
  and the datasource (`prisma.config.ts` points `schema` at the folder).
- Ids are `String @id @default(uuid(7)) @db.Uuid`.
- Every `DateTime` is `@db.Timestamptz(3)`: a moment in UTC with millisecond precision.
  A calendar day without a time (`Sprint.startDate`, `TaskTimer.date`) is `@db.Date`.
- Fields are camelCase, columns snake_case via `@map`; tables plural snake_case (`@@map("users")`).
- An enum is named in `UPPER_SNAKE_CASE` like a constant (`WORKSPACE_ROLE`), mapped to a snake_case
  type (`@@map("workspace_role")`), and declared below the model that uses it, in the model's file.

## Internal events

- A service calls another service directly when it needs the answer, or when the effect must roll back with the change
  (the task history, the audit, a cascade write): inside the transaction. It emits an event when it only reports a fact
  that others may react to and needs no answer (the sockets, the notifications, later the planner).
- An event is a fact in the past tense, `<domain>.<action>` with a dot (`task.updated`); a socket event keeps its colon
  (`task:updated`). Its name is a `<NAME>_BUS_EVENT` constant in `shared/constants/bus-events.constants.ts`, its payload
  an interface in the source module's `*.types.ts`, exported through `index.ts`; never in `packages/shared`; a line of
  `BusEventMap` in `shared/types` ties them.
- The event is emitted after the commit, never inside `runTransaction`, always as
  `await emitBusEvent(this.eventEmitter, NAME, payload)` (`common/events`, awaits `emitAsync`): the response leaves
  after its listeners (the task listeners read before they send, the access events take the rooms away). ESLint forbids
  `emit` and a direct `emitAsync` in `apps/api/src`. A listener stays light: a heavy subscriber hands its work to a queue.
- The payload is plain data: the entity as the response gives it, the ids and counts the listener needs (`parentIds`,
  `movedSubtasks`), never a row or a client.
- A listener is a provider with `@OnBusEvent(NAME)` (`common/events`; a raw `@OnEvent` is forbidden by ESLint) in the
  consumer's `listeners/` folder (`realtime/listeners/`), one class per source area, a provider of the consumer's own
  module, which imports the owner modules it calls (no `*ListenersModule`). It takes what it needs from the payload or
  from an owner service, never from `this.prisma.db`. The decorator sets `suppressErrors: true`: the bus logs its error,
  no `try` / `catch`, the response is unchanged.
- Only `modules/platform/realtime` imports `RealtimeService` and `@modules/platform/realtime` (ESLint
  `no-restricted-imports`): `PlatformModule`, which imports `RealtimeModule`, is the only exception; a service
  sends a socket event, and cuts a user's sockets, by emitting an event.

## Configuration

- Env variables are validated at startup by `validateEnv` (`ConfigModule` of `common/config`); an
  invalid env stops the start with a message that names every offending variable, never its value.
- The env is one flat zod schema in `common/config/config.schema.ts` that checks the real variable names,
  so an error names what to set in `.env`; `validateEnv` parses it and `toAppEnv` builds the camelCase object
  by domain (`app`, `database`) from named functions (`toAppConfig`, `toAuthConfig`, ...) of `config.utils.ts`. A new
  variable is a key in the schema and a line in one of them. Code reads
  it only through `getEnv(configService, 'database.url')`, never through `process.env`; the one
  exception is `apps/api/prisma.config.ts`, which the Prisma CLI loads outside the app. A flag derived
  from env (`app.isProduction`) is computed in `toAppEnv`, never by comparing `nodeEnv` in the
  code that uses it.
- No env variable has a default in code (`.default(...)`, a `DEFAULT_*` constant, a fallback per
  environment): each is required, listed in `.env.sample`, and a missing or empty one stops the start.
  An empty value is valid only where it means "off" (`ADMIN_EMAILS`: no admin).
- Each variable's rule is written inline in the one `envSchema`; only the building of the object is split
  into named functions, and the input type (`RawEnv`) is inferred from the schema. The constants only the schema uses live in `common/config/config.constants.ts`.
- `.env.sample` lists every key with a description as its value; `.env*` stays out of git.
