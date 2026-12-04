# Architecture Rules

`ai/map.md` says where every package and folder lives and what is still planned; this file says who
may depend on whom. `ai/rules/api.md` covers validation, errors and responses, `ai/rules/react.md`
components and server state, `ai/rules/security.md` isolation and secrets. Why the repo has this
shape: decisions `monorepo-with-backend-inside` and `zod-schemas-in-shared-package`.

## Workspace

- Dependencies point one way: `apps/*` → `packages/*`, through `workspace:*`. A package never imports
  from an app, and an app never imports from another app.
- `apps/web` and `apps/api` meet only over HTTP (and over WebSocket once real-time lands). The shape
  of what they exchange lives in `@atrium/shared`: both sides import the same schema.
- `packages/shared` holds zod schemas, the types inferred from them and constants. It imports no
  framework: no React, no NestJS, no Prisma, nothing that needs a browser or a server.
- Inside `packages/shared` a topic is a folder, plural where the word has a plural (`errors`,
  `health`), and its files sit in role folders ("Folders and indexes" below).
- A package is imported by its name (`@atrium/shared`) and only through its entry. No deep imports
  into another package's folders: what an app needs is exported from `src/index.ts` or does not exist
  yet.
- A schema, a type or a constant both apps need belongs in `packages/shared`; code only one app uses
  stays in that app.
- Tooling configs live once in the repo root. A package adds only what differs: its `tsconfig.json`
  extends `tsconfig.base.json`.

## Folders and indexes

- **Role folders.** Constants, schemas and types never lie loose. A topic of `packages/shared`, a
  feature of `apps/web`, a module of `apps/api`, and the `config/` and `lib/<name>/` folders of the
  API keep them in `constants/`, `schemas/`, `types/`, each file with the matching suffix
  (`error-code.constants.ts`, `error.schema.ts`, `error.types.ts`). A role folder appears only when
  there is something to put in it. The other files (module, controller, service, query, component)
  stay at the root of the feature or module.
- **Units.** A unit is a file together with the files that exist only for it: its test, its styles,
  its stories. A unit of one file lies directly in its parent folder (`types/health.types.ts`). A
  unit of two or more files gets a folder of its own, named after the file with the dot replaced by
  a hyphen: `error.schema.ts` and its test live in `error-schema/`, `health.service.ts` and its test
  in `health-service/`, `health-status.tsx` with its styles and test in `health-status/`. This holds
  everywhere, not only inside role folders. A test in `apps/api/tests/` does not make its subject a
  unit of two files.
- **Indexes.** A topic, a feature, a role folder and a unit folder each have an `index.ts` with named
  re-exports of what the folder offers. Code outside a folder imports the folder, never a file
  inside it; an index re-exports from the indexes below it.

```text
errors/
  index.ts
  constants/  error-code.constants.ts  index.ts
  schemas/    error-schema/{error.schema.ts, error.schema.test.ts, index.ts}  index.ts
  types/      error.types.ts  index.ts
```

## API layers (`apps/api`)

A request flows one way: global filter and pipes → controller → zod validation → service → Prisma.
Each part has one job:

| Layer                                 | Owns                                                     | Must not                                            |
| ------------------------------------- | -------------------------------------------------------- | --------------------------------------------------- |
| `main.ts`                             | starting the server: env, prefix, filter, pipes, OpenAPI | hold routes or logic                                |
| `app.module.ts`                       | the list of imported modules                             | hold a feature's providers                          |
| `config/`                             | reading and validating env variables                     | be bypassed by a direct `process.env`               |
| `db/`                                 | `PrismaService` and its module                           | know about HTTP or a feature                        |
| `lib/`                                | code without a feature: error classes, the error filter  | know about a feature                                |
| `modules/<name>/<name>.module.ts`     | wiring the feature's controller and providers            | hold logic                                          |
| `modules/<name>/<name>.controller.ts` | routes: validated input in, the service's result out     | query the database; hold business logic             |
| `modules/<name>/<name>.service.ts`    | the feature logic and its Prisma queries                 | know about HTTP: request, response, status, headers |

- One feature, one folder: `src/modules/<name>/`. A file appears only when the module needs it.
- A controller is thin: it reads the validated input, calls the service and returns its result.
- A service takes plain values (the user id, the validated body) and returns plain data. It signals a
  failure by throwing an `AppError` class (`NotFoundError`, …); it never sets a status or builds a
  response.
- A module uses another module only through its exported service, never through its controller.
- Modules are imported explicitly in `AppModule`; no auto-discovery.

## Data access

- Services use Prisma directly through `PrismaService`; there is no repository layer.
- Writes that belong together run in one transaction.
- Aggregates are computed in the database, not by loading rows into JavaScript.
- A list that matches nothing is not an error.
- The schema changes only through a Prisma migration committed to the repo.

## Configuration

- Env variables are read only in `config/`, validated at startup; an invalid env stops the start with
  a message that names every offending variable.
- `.env.sample` lists every key with a description as its value; `.env*` stays out of git.

## Web layers (`apps/web`)

The web app is feature-first. Imports point one way: `app` → `features` → `shared`.

| Layer                  | Owns                                                           | Must not                           |
| ---------------------- | -------------------------------------------------------------- | ---------------------------------- |
| `src/main.tsx`         | mounting the app                                               | hold components or logic           |
| `src/app/`             | the app composition: root component, providers, later routes   | hold a feature's logic             |
| `src/features/<name>/` | one feature: its service, queries, components, styles, tests   | reach into another feature's files |
| `src/shared/`          | what several features use: styles, tokens, test helpers, utils | import from `features/` or `app/`  |

- A feature's public entry is its `index.ts`: `app` and other features import only from it.
- Inside a feature, data flows one way: service → query → component. The service makes the request
  and validates the answer, the query file holds the TanStack Query hooks, a component renders
  (`ai/rules/react.md`).
- Something two features need moves to `src/shared/`; a feature never copies it.

## Boundaries

- No `try/catch` in a controller or a service unless it has a real local recovery path; errors travel
  to the error filter.
- The API can be assembled without listening on a port, so the tests drive it in-process.
- Only the test helpers may wipe tables, and never against a database they were not pointed at
  explicitly.
- No global mutable state on the web outside the query cache and the small UI stores.
- No new layer, abstraction or pattern from `ai/rules/scope.md` without an explicit request.
