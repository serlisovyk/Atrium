# Architecture Rules

The repo maps (`ai/map.md`, `ai/map/`) say where every package and folder lives and what is still
planned; this file says who may depend on whom. `ai/rules/api.md` covers validation, errors and
responses, `ai/rules/react.md` components and server state, `ai/rules/security.md` isolation and
secrets. Why the repo has this shape: decisions `monorepo-with-backend-inside` and
`zod-schemas-in-shared-package`.

## Workspace

- Dependencies point one way: `apps/*` → `packages/*`, through `workspace:*`. A package never imports
  from an app, and an app never imports from another app.
- `apps/web` and `apps/api` meet only over HTTP and over WebSocket. The shape
  of what they exchange lives in `@atrium/shared`: both sides import the same schema.
- `packages/shared` holds zod schemas, the types inferred from them and constants. It imports no
  framework: no React, no NestJS, no Prisma, nothing that needs a browser or a server.
- Inside `packages/shared` a topic is a folder, plural where the word has a plural (`errors`,
  `health`), and its files sit in role folders ("Folders and indexes" below).
- A package is imported by its name (`@atrium/shared`) and only through its declared entries: `.`, and
  for `@atrium/ui` also `./styles.css` and the test-only `./testing`. No deep imports into another
  package's folders: what an app needs is exported from `src/index.ts` or does not exist yet.
- A schema, a type or a constant both apps need is in `packages/shared`; code of one app stays in it.
- Tooling configs live once in the repo root. A package adds only what differs: its `tsconfig.json`
  extends `tsconfig.base.json`.

## Folders and indexes

- **Role folders** (`packages/shared` and `apps/web`). Constants, schemas and types never lie loose.
  A topic of `packages/shared` and a feature of `apps/web` keep them in `constants/`, `schemas/`,
  `types/`, each file with the matching suffix (`error-code.constants.ts`, `error.types.ts`; the
  schemas of `packages/shared` are a file per resource, `error.schemas.ts`, and those of a web feature
  one file, `<feature>.schemas.ts`: `ai/rules/style.md`). A role folder appears only when there is
  something to put in it. In `apps/web` the components of a feature, of `app/layout/` and of a
  `shared/` area live in `components/`, one unit folder each, with an `index.tsx`; `hooks/`,
  `constants/`, `types/` and `utils/` stay beside it. The TanStack Query hooks of a feature are one
  file in `queries/` (`<feature>.queries.ts`); the service stays at the root of the feature.
- **Units.** A unit is a file together with the files that exist only for it: its test, its styles,
  its stories. A unit of one file lies directly in its parent folder (`types/health.types.ts`), except
  a component, a hook, a utility and a store, which always have a folder (`ai/rules/style.md`). A
  unit of two or more files gets a folder of its own, named after the file with the dot replaced by
  a hyphen: `sidebar.tsx` with its styles and test in `sidebar/`; the schemas of `packages/shared`
  are the exception (`ai/rules/style.md`). The hooks and the pure helpers of a unit sit in its
  `hooks/<name>/` and `utils/<name>/`. This holds in `packages/shared`, `packages/ui` and
  `apps/web`, not only inside role folders.
- **The API is flat** (decision `api-layout-after-swoosh`). In `apps/api` the files of a folder lie
  side by side, each with its role suffix: `errors.constants.ts`, `system.types.ts`,
  `all-exceptions.filter.ts`. No role folders and no unit folders. The tests of the API are not in
  `src`: they live in `apps/api/tests/` (`ai/rules/testing.md`).
- **A domain group** is a folder of `src/modules/` that holds the features of one domain: `identity`,
  `workspaces`, `tracker` (decision `api-domain-groups`); `system`, `audit` and `realtime` are
  cross-cutting and stay outside. A group has no `index.ts`: code imports the feature folder
  (`@modules/identity/auth`), never the group, or `identity` ↔ `realtime` ↔ `workspaces` become import
  cycles. The one file import is the group module in `AppModule`.
- **A sub-feature** is a part of a feature with routes or providers of its own (`tasks/comments/`,
  `projects/guests/`): a folder inside the feature, flat like any other, with its own `index.ts`
  (decision `api-subfeatures-in-the-parent-folder`). It keeps its file names (`task-comments.service.ts`)
  and, when it is a Nest module, its own module. The index of the feature does not re-export its
  sub-features: another feature imports `@modules/tracker/tasks/history`, never
  `@modules/tracker/tasks`, so that
  `projects` and `tasks` do not import each other's index. A sub-feature belongs to its feature, so it
  imports the feature's files relatively (`../tasks.constants`), never the feature's index or alias,
  and the feature imports the sub-feature by its index (`./history`), never a file inside.
- **Indexes.** A topic, a feature, a role folder, a unit folder, and a folder of `apps/api` that
  other code imports each have an `index.ts` (`index.tsx` when it re-exports only components) with named
  re-exports of what the folder offers. Code
  outside a folder imports the folder, never a file inside it; an index re-exports from the indexes
  below it.

```text
errors/
  index.ts
  constants/  error-code.constants.ts  index.ts
  schemas/    error.schemas.ts  error.schemas.spec.ts  index.ts
  types/      error.types.ts  index.ts
```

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
  `realtime`). A file appears only when the module needs it.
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

- Services use Prisma directly through `PrismaService`; there is no repository layer.
- Every model has one owner module (the table in `ai/map/api.md`). Another module reads or writes it only
  through a method of the owner's service, which takes the caller's transaction client as its last
  parameter. A relation filter and a nested `select` in a query of one's own model are fine; a nested
  write into another model is not (decision `model-owner-services`).
- Writes that belong together run in one transaction.
- Aggregates are computed in the database, not by loading rows into JavaScript.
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

## Web layers (`apps/web`)

The web app is feature-first. Imports point one way: `app` → `pages` → `features` → `shared`.

| Layer                  | Owns                                                         | Must not                           |
| ---------------------- | ------------------------------------------------------------ | ---------------------------------- |
| `src/main.tsx`         | mounting the app                                             | hold components or logic           |
| `src/app/`             | the app composition: `App`, providers, routes, router tests  | hold a feature's logic             |
| `src/app/layout/`      | the app shell: header, sidebar                               | hold a feature's logic             |
| `src/pages/`           | the pages the routes render, assembled from features         | hold a feature's logic             |
| `src/features/<name>/` | one feature: its service, queries, components, styles, tests | reach into another feature's files |
| `src/shared/`          | what several features use: api, session, forms, i18n, utils  | import from `features/` or `app/`  |

- `features/` holds features only: the app shell is `app/layout/`, pages are `src/pages/`. The
  components of `app/layout/` sit in its `components/` and carry no `app` prefix (`header/`,
  `sidebar/`); the root component is `app/app.tsx`, beside `providers.tsx` and `router.ts`.
- A route renders a page, a page composes the components of features and holds no logic of its own;
  a feature exports what a page needs, never the page itself.
- A feature's public entry is its `index.ts`: `app`, `pages` and other features import only from it.
- Inside a feature, data flows one way: service → queries → component. The service makes the request
  and validates the answer, the queries file holds the hooks over TanStack Query, a component renders
  what they return (`ai/rules/react.md`).
- Something two features need moves to `src/shared/`; a feature never copies it.
- `shared/api` is the HTTP transport (axios instance, `BaseService`, refresh, `parseApiError`);
  `shared/session` holds the access token store. `api` imports `session`, never the other way.

## Boundaries

- No `try/catch` in a controller or a service unless it has a real local recovery path; errors travel
  to the error filter.
- The API can be assembled without listening on a port, so the tests drive it in-process.
- Only test helpers wipe tables, and only in a database they were pointed at explicitly.
- No global mutable state on the web outside the query cache, the small UI stores and the access
  token of `shared/session`.
- No new layer, abstraction or pattern from `ai/rules/scope.md` without an explicit request.
