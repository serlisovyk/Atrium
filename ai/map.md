# Repo map

Navigation only: where things live; how it works is in the code, why in `ai/decisions/`. A _planned_
part does not exist yet: the task that builds it replaces the mark with what was built. The map of
an area is in `ai/map/`: a task edits the map of the area it changes.

## Maps

- `ai/map/api/` — `apps/api`: modules by domain group, folders, scripts, where the OpenAPI document lives.
- `ai/map/web/` — `apps/web`: folders, routes, scripts.
- `ai/map/packages.md` — `packages/shared` and `packages/ui`.

## Repo

- `package.json` — root scripts (`pnpm -r` for `dev`, `build`, `typecheck`, `test`, `test:coverage`; `test:e2e`, `lint`, `format`, `size`, `audit:deps`, `db:up`, `demo:seed`).
- `.size-limit.json` — the gzip budgets of the built web bundle (entry JS, all JS, all CSS), checked by `pnpm size` after `pnpm build`.
- `pnpm-workspace.yaml` — the workspace, the `catalog` (one version per dependency), `allowBuilds` (only `argon2`), `overrides`.
- `tsconfig.base.json` — the strict flags, bundler resolution; packages extend it.
- `eslint.config.js` — flat config: `typescript-eslint` strict and stylistic, React rules for web and ui, import order for the API (`eslint-plugin-perfectionist`), no `this.prisma.db` outside API repositories, Prettier.
- `stylelint.config.js`, `.prettierrc`, `.prettierignore` — Stylelint (standard, camelCase classes) and Prettier;
  Prettier also reads `.gitignore`, so `.prettierignore` lists only what git keeps.
- `.husky/pre-commit`, `.lintstagedrc.json` — the pre-commit hook.
- `README.md` — for people: features, stack, env, scripts, endpoints.
- `AGENTS.md` — the entry point for agents; `CLAUDE.md` points to it.
- `ai/` — agent docs: this map and `map/`, `workflow.md`, `rules/`, `skills/`, `decisions/`, `prompts/`,
  `linear-task-template.md`, and the archive `superpowers/` (`plans/`, `specs/`).
- `.claude/skills/` — a thin Claude Code skill per playbook of `ai/skills/`.
- `.claude/worktrees/` (a worktree each), `.claude/settings.local.json`, `.superpowers/` (agent scratch),
  `.playwright-mcp/` (browser tool output): git-ignored.
- `docker-compose.dev.yml` — the dev PostgreSQL 16 and Redis 7 (`db:up`, `db:down`).
- `.github/workflows/ci.yml` — CI per push: `check`, `integration`, `e2e`, `audit`.
- `.github/dependabot.yml` — weekly grouped dependency updates (`npm`, `github-actions`).

## Packages

| Package                            | Name             | Holds                                             | Map                  |
| ---------------------------------- | ---------------- | ------------------------------------------------- | -------------------- |
| `packages/shared`                  | `@atrium/shared` | zod schemas, their types, constants: the contract | `ai/map/packages.md` |
| `apps/api`                         | `@atrium/api`    | the NestJS REST API on PostgreSQL through Prisma  | `ai/map/api/`        |
| `apps/web`                         | `@atrium/web`    | the Vite + React SPA                              | `ai/map/web/`        |
| `packages/ui`                      | `@atrium/ui`     | own components with CSS Modules, tokens, themes   | `ai/map/packages.md` |
| `packages/planner` _(proposed)_    | —                | the scheduling algorithm as a pure function       | —                    |
| `apps/collab` _(planned, phase 5)_ | —                | the Hocuspocus server for collaborative documents | its own file         |

## Path aliases

Declared in each app's `tsconfig.json` (`paths`), read by Vite and Vitest, repeated in the API `.swcrc`: `ai/rules/style/`.

| App        | Aliases                                                                           |
| ---------- | --------------------------------------------------------------------------------- |
| `apps/api` | `@common/*`, `@modules/*`, `@scripts/*`, `@shared/*`; `@app/module` for the tests |
| `apps/web` | `@app/*`, `@pages/*`, `@features/*`, `@shared/*`, `@ui/*`                         |

## Environment

Every key is in `apps/api/.env.sample` with a description as its value; `.env*` is git-ignored.
Variables: `NODE_ENV` (default `development`), `PORT` (default `3000`), `LOG_LEVEL` (default by `NODE_ENV`), `TRUST_PROXY` (trusted proxies, default 0), `DATABASE_URL`, `REDIS_URL` (`redis://` or `rediss://`, required),
`WEB_URL` (the web app's address, no default), `JWT_ACCESS_SECRET` (32+ chars), `ADMIN_EMAIL` (empty: no admin), `DEMO_PASSWORD` (default `demo-pass-123`, the demo seed); read in camelCase: `getEnv(configService, 'app.port')`.
`apps/web/.env.sample`: `API_URL` (unset: nothing is proxied).

## Not in this project

- A server-rendering framework, a backend-as-a-service, GraphQL or tRPC, a task runner: `ai/rules/scope.md`.
- A utility CSS framework, a UI kit, a CSS preprocessor or CSS-in-JS; offline mode, a mobile app, a WYSIWYG editor; a public demo before phase 6.
