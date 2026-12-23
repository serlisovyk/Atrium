# Repo map

Navigation only: where things live; how it works is in the code, why in `ai/decisions/`. A _planned_
part does not exist yet: the task that builds it replaces the mark with what was built. The map of
an area is in `ai/map/`: a task edits the map of the area it changes. What a map holds and what it
does not: `ai/rules/docs.md`.

## Maps

- `ai/map/api/` — `apps/api`: folders and modules, who owns each model, scripts.
- `ai/map/web/` — `apps/web`: folders, the app shell, the features.
- `ai/map/backup.md` — `apps/backup`.
- `ai/map/packages.md` — `packages/shared` and `packages/ui`.

## Repo

| File / folder                                        | Holds                                                  |
| ---------------------------------------------------- | ------------------------------------------------------ |
| `package.json`                                       | the root scripts: `AGENTS.md`, "Commands"              |
| `pnpm-workspace.yaml`                                | the workspace, the dependency `catalog`, `overrides`   |
| `tsconfig.base.json`                                 | the strict flags every package extends                 |
| `eslint.config.js`                                   | the one ESLint flat config                             |
| `stylelint.config.js`, `.prettierrc`                 | Stylelint and Prettier                                 |
| `.husky/pre-commit`, `.lintstagedrc.json`            | the pre-commit hook                                    |
| `.gitattributes`                                     | LF line endings for every text file                    |
| `scripts/docs-check/`                                | `pnpm docs:check`: the entry `docs-check.js`, the spec |
| `scripts/api-affected/`                              | `test:integration:affected` of the API: file to spec   |
| `scripts/verify/`                                    | `pnpm verify`, `verify:full`: the checks, parallel     |
| `vitest.config.js`                                   | the root Vitest run of `scripts/` (`pnpm test`)        |
| `.size-limit.json`                                   | the gzip budgets of the built web bundle (`pnpm size`) |
| `docker-compose.dev.yml`                             | dev services; profile `backup`: the backup app         |
| `.github/workflows/ci.yml`, `.github/dependabot.yml` | CI per push; dependency updates                        |
| `.github/workflows/codeql.yml`, `.github/codeql/`    | CodeQL analysis of the code and its config             |
| `README.md`                                          | for people: overview, quick start, the root scripts    |
| `apps/*/README.md`, `packages/*/README.md`           | for people: env, scripts and how to run that part      |
| `AGENTS.md`, `CLAUDE.md`                             | the entry point for agents; `CLAUDE.md` points to it   |
| `ai/`                                                | agent docs: maps, workflow, rules, skills, decisions   |
| `ai/prompts/`                                        | prompts that start agent sessions (task, orchestrator) |
| `ai/task-template.md`                                | the template of a task                                 |
| `ai/superpowers/`                                    | the archive of plans and specs                         |
| `.claude/skills/`                                    | a thin Claude Code skill per playbook of `ai/skills/`  |

Git-ignored: `.claude/worktrees/`, `.claude/settings.local.json`, `.superpowers/`,
`.playwright-mcp/`.

## Packages

| Package                            | Name             | Holds                                             | Map                  |
| ---------------------------------- | ---------------- | ------------------------------------------------- | -------------------- |
| `packages/shared`                  | `@atrium/shared` | zod schemas, their types, constants: the contract | `ai/map/packages.md` |
| `apps/api`                         | `@atrium/api`    | the NestJS REST API on PostgreSQL through Prisma  | `ai/map/api/`        |
| `apps/web`                         | `@atrium/web`    | the Vite + React SPA                              | `ai/map/web/`        |
| `apps/backup`                      | `@atrium/backup` | the NestJS process that dumps the database        | `ai/map/backup.md`   |
| `packages/ui`                      | `@atrium/ui`     | own components with CSS Modules, tokens, themes   | `ai/map/packages.md` |
| `packages/planner` _(proposed)_    | —                | the scheduling algorithm as a pure function       | —                    |
| `apps/collab` _(planned, phase 5)_ | —                | the Hocuspocus server for collaborative documents | its own file         |

## Path aliases

Declared in each app's `tsconfig.json` (`paths`), read by Vite and Vitest, the `src` aliases of the
API repeated in its `.swcrc` (the build compiles only `src`): `ai/rules/style/`.

| App              | Aliases                                                   |
| ---------------- | --------------------------------------------------------- |
| `apps/api`       | `@common/*`, `@modules/*`, `@scripts/*`, `@shared/*`      |
| `apps/api` tests | `@app/module`, `@tests/*`                                 |
| `apps/web`       | `@app/*`, `@pages/*`, `@features/*`, `@shared/*`, `@ui/*` |

## Environment

The keys, their defaults and meaning: `apps/api/.env.sample` and `apps/web/.env.sample`; `.env*` is
git-ignored. The API reads them through `getEnv(configService, 'app.port')`.

## Not in this project

- A server-rendering framework, a backend-as-a-service, GraphQL or tRPC, a task runner:
  `ai/rules/scope.md`.
- A utility CSS framework, a UI kit, a CSS preprocessor or CSS-in-JS.
- Offline mode, a mobile app, a WYSIWYG editor; a public demo before phase 6.
