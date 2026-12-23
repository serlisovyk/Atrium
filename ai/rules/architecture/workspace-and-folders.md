# Architecture: workspace and folders

## Workspace

- Dependencies point one way: `apps/*` → `packages/*`, through `workspace:*`. A package never
  imports from an app, and an app never imports from another app.
- `apps/web` and `apps/api` meet only over HTTP and over WebSocket. The shape of what they exchange
  lives in `@atrium/shared`: both sides import the same schema.
- `apps/backup` and `apps/api` meet only in Redis: the API lists and starts the jobs of the queue
  `backups` by the names of `@atrium/shared`, the backup app runs them. The backup app reaches the
  database only through the clients of Postgres, never through Prisma or the code of the API.
- `packages/shared` holds zod schemas, the types inferred from them and constants. It imports no
  framework: no React, no NestJS, no Prisma, nothing that needs a browser or a server.
- Inside `packages/shared` a topic is a folder, plural where the word has a plural (`errors`,
  `health`), and its files sit in role folders ("Folders and indexes" below).
- A package is imported by its name (`@atrium/shared`) and only through its declared entries: `.`,
  and for `@atrium/ui` also `./styles.css` and the test-only `./testing`. No deep imports into
  another package's folders: what an app needs is exported from `src/index.ts` or does not exist
  yet.
- A schema, a type or a constant both apps need is in `packages/shared`; code of one app stays in
  it.
- Tooling configs live once in the repo root. A package adds only what differs: its `tsconfig.json`
  extends `tsconfig.base.json`.

## Folders and indexes

- **Role folders** (`packages/shared` and `apps/web`). Constants, schemas and types never lie loose.
  A topic of `packages/shared` and a feature of `apps/web` keep them in `constants/`, `schemas/`,
  `types/`, each file with the matching suffix (`error-code.constants.ts`, `error.types.ts`; the
  schemas of `packages/shared` are a file per resource, `error.schemas.ts`, and those of a web
  feature one file, `<feature>.schemas.ts`: `ai/rules/style/`). A role folder appears only when
  there is something to put in it. In `apps/web` the components of a feature, of `app/layout/` and
  of a `shared/` area live in `components/`, one unit folder each, with an `index.tsx`; `hooks/`,
  `constants/`, `types/` and `utils/` stay beside it. The TanStack Query hooks of a feature are one
  file in `queries/` (`<feature>.queries.ts`); the service stays at the root of the feature.
- **Units.** A unit is a file together with the files that exist only for it: its test, its styles,
  its stories. A unit of one file lies directly in its parent folder (`types/health.types.ts`),
  except a component, a hook, a utility and a store, which always have a folder (`ai/rules/style/`).
  A unit of two or more files gets a folder of its own, named after the file with the dot replaced
  by a hyphen: `sidebar.tsx` with its styles and test in `sidebar/`; the schemas of
  `packages/shared` are the exception (`ai/rules/style/`). The hooks and the pure helpers of a unit
  sit in its `hooks/<name>/` and `utils/<name>/`. This holds in `packages/shared`, `packages/ui` and
  `apps/web`, not only inside role folders.
- **The API is flat** (decision `api-layout-after-swoosh`), `apps/backup` too. In `apps/api` the
  files of a folder lie side by side, each with its role suffix: `errors.constants.ts`,
  `system.types.ts`, `all-exceptions.filter.ts`. No role folders and no unit folders. The tests of
  the API are not in `src`: they live in `apps/api/tests/` (`ai/rules/testing/`).
- **A domain group** is a folder of `src/modules/` that holds the features of one domain:
  `identity`, `workspaces`, `tracker`, `admin`, `activity`, `platform` (decisions
  `api-domain-groups`, `api-admin-group`, `api-activity-platform-groups`); no module lies outside a
  group. A group has an `index.ts` that exports its group module, which only `AppModule` imports;
  code imports the feature folder (`@modules/identity/auth`), never the group, or `identity` ↔
  `realtime` ↔ `workspaces` become import cycles.
- **A sub-feature** is a part of a feature with routes or providers of its own (`tasks/comments/`,
  `projects/guests/`): a folder inside the feature, flat like any other, with its own `index.ts`
  (decision `api-subfeatures-in-the-parent-folder`). It keeps its file names
  (`task-comments.service.ts`) and, when it is a Nest module, its own module. The index of the
  feature does not re-export its sub-features: another feature imports
  `@modules/tracker/tasks/history`, never `@modules/tracker/tasks`, so that `projects` and `tasks`
  do not import each other's index. A sub-feature belongs to its feature, so it imports the
  feature's files relatively (`../tasks.constants`), never the feature's index or alias, and the
  feature imports the sub-feature by its index (`./history`), never a file inside.
- **Indexes.** A topic, a feature, a role folder, a unit folder, and a folder of `apps/api` that
  other code imports each have an `index.ts` (`index.tsx` when it re-exports only components) with
  named re-exports of what the folder offers. Code outside a folder imports the folder, never a file
  inside it; an index re-exports from the indexes below it.

```text
errors/
  index.ts
  constants/  error-code.constants.ts  index.ts
  schemas/    error.schemas.ts  error.schemas.spec.ts  index.ts
  types/      error.types.ts  index.ts
```
