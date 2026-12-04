# Repo map

Navigation only: where things live and who owns what. How it works is in the code, why in
`ai/decisions/`. A part marked _planned_ does not exist yet: the task that builds it replaces the
mark with what was built.

## Repo

- `package.json` — root scripts `dev`, `build`, `typecheck`, `test` (each runs `pnpm -r`), `lint`,
  `lint:fix`, `lint:css`, `format`, `format:check`, `prepare` (Husky), `db:up`, `db:down`.
- `package.json` also holds every tooling devDependency; `packageManager` pins pnpm, `engines` Node.
- `pnpm-workspace.yaml` — the workspace (`packages/*`, `apps/*`) and the `catalog`: the one version
  of a dependency several packages use (`vite`, `vitest`, `zod`), referenced as `catalog:`.
- `pnpm-lock.yaml` — the only lockfile.
- `tsconfig.base.json` — the strict TypeScript flags, `noEmit`, bundler resolution; packages extend it.
- `eslint.config.js` — flat config: recommended rules, `typescript-eslint` strict and stylistic
  type-checked, `consistent-type-imports`, Node globals, browser globals for `apps/web`, the
  `no-unsafe-*` rules off in test files, Prettier.
- `stylelint.config.js` — `stylelint-config-standard`, camelCase class names for CSS Modules.
- `.prettierrc`, `.prettierignore` — Prettier.
- `.husky/pre-commit`, `.lintstagedrc.json` — the pre-commit hook: lint-staged runs ESLint, Stylelint
  and Prettier on the staged files.
- `README.md` — the title and one line; the full README is _planned_ (MY-395).
- `AGENTS.md` — the entry point for agents; `CLAUDE.md` points to it.
- `ai/` — agent docs: this map, `workflow.md`, `rules/`, `skills/`, `decisions/`, `prompts/`,
  `linear-task-template.md`, and the archive `superpowers/` (`plans/`, `specs/`).
- `.claude/worktrees/` — one git worktree per task; ignored by git.
- `.superpowers/` — local scratch of the agent tooling; ignored by git, the linters and Prettier.
- _Planned:_ `docker-compose.dev.yml` (the dev PostgreSQL behind `db:up` and `db:down`, MY-393),
  `.github/workflows/ci.yml` (CI on every push, MY-395).

## Packages

The layer rules are in `ai/rules/architecture.md`.

| Package                            | Name             | Holds                                             |
| ---------------------------------- | ---------------- | ------------------------------------------------- |
| `packages/shared`                  | `@atrium/shared` | zod schemas, their types, constants: the contract |
| `apps/api` _(planned, MY-393)_     | `@atrium/api`    | the NestJS REST API on PostgreSQL through Prisma  |
| `apps/web` _(planned, MY-394)_     | `@atrium/web`    | the Vite + React SPA                              |
| `packages/ui` _(planned, phase 0)_ | —                | own components with CSS Modules, tokens, themes   |
| `packages/planner` _(proposed)_    | —                | the scheduling algorithm as a pure function       |
| `apps/collab` _(planned, phase 3)_ | —                | the Hocuspocus server for collaborative documents |

## Shared package (`packages/shared`)

- `src/index.ts` — the only public entry: everything an app may use is exported here.
- `src/<topic>/<role>/` — a folder per topic, inside it a folder per role (`constants`, `schemas`,
  `types`); the topic and each role have an `index.ts`; a schema and its test share a folder
  (`schemas/error-schema/`):
  - `errors` — `constants` (`ERROR_CODE`), `schemas` (`errorResponseSchema`, the error envelope),
    `types` (`ErrorCode`, `ErrorResponse`).
  - `health` — `schemas` (`healthResponseSchema`), `types` (`HealthResponse`).
- `tsconfig.json` `paths` — `@/*` is the alias of the package for its own `src`, read by the build
  and the tests too; each app repeats it in its `tsconfig.json` to typecheck the source.
- `vite.config.ts` — the library build: one ESM file `dist/index.js`, `zod` stays external.
- `package.json` `exports` — types come from `src/index.ts`, the running code from `dist/index.js`:
  an app typechecks without a build, but runs and tests against the built file, so `pnpm build` goes
  before `pnpm test`.

## API (`apps/api`, planned)

| Folder / file         | Holds                                                               |
| --------------------- | ------------------------------------------------------------------- |
| `src/main.ts`         | the entry: env, global prefix `api/v1`, error filter, OpenAPI       |
| `src/app.module.ts`   | the root module: the list of imported modules                       |
| `src/config/`         | the one reader of env variables, validated at startup               |
| `src/db/`             | `PrismaService` and its module                                      |
| `src/lib/`            | code without a feature: `AppError` classes, the error filter        |
| `src/modules/<name>/` | one folder per feature: module, controller, service                 |
| `prisma/`             | the Prisma schema and migrations                                    |
| `tests/`              | e2e tests over the assembled app, integration tests on the database |

Request flow: global filter and pipes → controller → zod validation → service → Prisma → PostgreSQL;
any error ends in the error filter.

## Web app (`apps/web`, planned)

| Folder / file          | Holds                                                       |
| ---------------------- | ----------------------------------------------------------- |
| `index.html`           | the page shell                                              |
| `src/main.tsx`         | the entry: mounts the app                                   |
| `src/app/`             | the root component and the providers; the routes come later |
| `src/features/<name>/` | one folder per feature: service, query, components, styles  |
| `src/shared/styles/`   | global CSS: reset and design tokens                         |
| `src/shared/testing/`  | test helpers: rendering with providers, a `fetch` stub      |

The dev server runs on port 5173 and proxies `/api` to the API on port 3000.

## Endpoints (planned)

| Endpoint             | Answers                                                       |
| -------------------- | ------------------------------------------------------------- |
| `GET /api/v1/health` | `200` when the API and the database are up, `503` otherwise   |
| `GET /docs`          | Swagger UI; the OpenAPI document itself is at `/openapi.json` |

## Path aliases (planned)

Declared in each app's `tsconfig.json` (`paths`) and mirrored in its build and test configs. Rules in
`ai/rules/style.md`.

| App        | Aliases                                    |
| ---------- | ------------------------------------------ |
| `apps/api` | `@config`, `@db/*`, `@lib/*`, `@modules/*` |
| `apps/web` | `@app/*`, `@features/*`, `@shared/*`       |

## Environment (planned)

Every key is in `apps/api/.env.sample` with a description as its value; `.env*` is git-ignored.
Planned with the API skeleton: `NODE_ENV`, `PORT`, `DATABASE_URL`.

## Not in this project

- A server-rendering framework, a backend-as-a-service, GraphQL or tRPC, a task runner on top of
  pnpm: `ai/rules/scope.md`.
- A utility CSS framework, a UI kit, a CSS preprocessor or CSS-in-JS.
- A repository layer: services query Prisma directly.
- Offline mode, a mobile app, a WYSIWYG editor, a public demo deployment.
- Pull requests: branches are merged locally (`ai/workflow.md`).
