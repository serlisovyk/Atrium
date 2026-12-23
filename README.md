# Atrium

🏛️ A workspace for work and study: tasks, documents and a personal planner in one place.

Atrium is a pnpm monorepo in strict TypeScript: a NestJS REST API on PostgreSQL, a Vite + React
single-page app, a backup process, and a shared package of zod schemas that both sides validate
against. The shared base (layout, auth, utilities) is written once, and each module (kanban board,
markdown editor, planner) lives on top of it. It is also a bachelor's qualification work.

Built today: the base (accounts, workspaces, audit logs) and the task tracker. Planned: the personal
planner, collaborative markdown documents with a note graph, and a public demo.

## ✨ Features

- Accounts with email and password (GitHub and Google sign-in in the API), device sessions, account
  deletion, an admin who bans accounts and makes reset links
- Workspaces with roles (owner, admin, member, guest), invite links and an audit log
- Projects with their own statuses and labels, task templates and a trash with undo
- A kanban board, a filterable list and «My tasks», with drag-and-drop by mouse, touch and keyboard
- Tasks with subtasks, file attachments, markdown with pictures, comments, history, links between
  tasks and watchers
- Sprints with a backlog, story points, velocity and burndown, and project analytics
- Time tracking: entries, a timer and time reports
- Search and a command palette (`Ctrl+K`) over tasks, projects and comments; keyboard shortcuts
- Real-time updates over WebSocket, notifications and saved items
- Ukrainian and English, light, dark and system themes, accessibility settings, a built-in help
- A nightly dump of the database, seen and started from the admin screen of background jobs

## 🧰 Tech Stack

- Node.js 24, pnpm workspaces, TypeScript (strict)
- NestJS 11, PostgreSQL 16 with Prisma 7, Redis 7, BullMQ, Socket.IO, nestjs-pino
- S3-compatible file storage: AWS S3, SeaweedFS in development
- zod and nestjs-zod, Swagger / OpenAPI
- React 19 with the React Compiler, Vite, TanStack Router and Query, Zustand, i18next
- CSS Modules and an own component library, no UI kit
- Vitest, Testing Library, Supertest, Playwright, axe
- ESLint, Stylelint, Prettier, Husky, lint-staged, Docker Compose, GitHub Actions

## 🏁 Quick Start

You need Node.js 24 or newer, pnpm (the version is pinned in `packageManager`; Corepack installs it)
and Docker for the dev PostgreSQL, Redis and file storage.

```bash
pnpm install      # dependencies, the pre-commit hook and the Prisma client; needs no database
pnpm db:up        # PostgreSQL on 5432, Redis on 6379 and S3 storage on 8333 in Docker
```

Create `apps/api/.env` (the keys are described in `apps/api/.env.sample`) and `apps/web/.env`:

```bash
# apps/api/.env
NODE_ENV=development
LOG_LEVEL=debug
PORT=3000
TRUST_PROXY=0
DATABASE_URL=postgresql://atrium:atrium@localhost:5432/atrium
REDIS_URL=redis://localhost:6379
WEB_URL=http://localhost:5173
JWT_ACCESS_SECRET=<at least 32 random characters>
ADMIN_EMAILS=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
S3_ENDPOINT=http://localhost:8333
S3_REGION=us-east-1
S3_BUCKET=atrium
S3_ACCESS_KEY_ID=atrium
S3_SECRET_ACCESS_KEY=atrium-secret
S3_FORCE_PATH_STYLE=true

# apps/web/.env
API_URL=http://localhost:3000
```

```bash
pnpm --filter @atrium/api exec prisma migrate deploy   # the schema of a fresh database
pnpm build        # the apps run against the built @atrium/shared and @atrium/ui
pnpm dev          # the API on :3000 and the web app on :5173, which proxies /api to it
```

Open `http://localhost:5173`. Swagger UI is at `http://localhost:3000/docs` and the OpenAPI document
at `/openapi.json`. Build again after a change to `packages/shared` or `packages/ui`.

Backups are optional in development: the app runs in Docker, as Windows has no `pg_dump`, and writes
to `.backups/` ([`apps/backup`](apps/backup/README.md)).

```bash
docker compose -f docker-compose.dev.yml --profile backup up -d --build backup
```

## 📁 Structure

```text
apps/
  api/        NestJS REST API: src/, prisma/ (schema, migrations), tests/
  web/        Vite + React SPA: src/, e2e/ (Playwright), public/
  backup/     NestJS process without HTTP: the nightly dump of the database
packages/
  shared/     zod schemas, their types and constants: the API contract
  ui/         own components, design tokens, light and dark themes
ai/           agent docs: maps, rules, decisions, workflow, plans
docker-compose.dev.yml   dev PostgreSQL, Redis, S3 storage and, by profile, the backup app
```

Each part has its own README: [`apps/api`](apps/api/README.md) (env, Docker, scripts, production,
jobs, errors, logs), [`apps/web`](apps/web/README.md) (scripts, proxy, showcase, browser tests),
[`apps/backup`](apps/backup/README.md) (backups, env, Docker),
[`packages/shared`](packages/shared/README.md) and [`packages/ui`](packages/ui/README.md). The
contract of the API is its OpenAPI document (`/docs`, `/openapi.json`). The folders in detail are
mapped in [`ai/map.md`](ai/map.md); [`AGENTS.md`](AGENTS.md) is the entry point for AI agents and
holds the rules of the work.

## 🚀 Scripts

Run from the repo root. One package: `pnpm --filter @atrium/<name> <script>`; the scripts of an app
are in its README.

| Script                             | What it does                                                                        |
| ---------------------------------- | ----------------------------------------------------------------------------------- |
| `pnpm install`                     | installs every package, the Git hook and the Prisma client                          |
| `pnpm build`                       | builds every package; build before the tests                                        |
| `pnpm dev`                         | the dev script of every package but the backup app, in parallel                     |
| `pnpm typecheck`                   | `tsc --noEmit` in every package                                                     |
| `pnpm lint`, `pnpm lint:fix`       | ESLint: type-checked and accessibility rules, cached; `lint:fix` fixes              |
| `pnpm lint:css`                    | Stylelint on every CSS file                                                         |
| `pnpm docs:check`                  | size limits and relative links of the agent docs; limits: `ai/rules/docs.md`        |
| `pnpm format`, `pnpm format:check` | applies Prettier; checks only; cached                                               |
| `pnpm verify`, `pnpm verify:full`  | lint, format, tests of the change / of all with coverage; `main`                    |
| `pnpm test`                        | unit and e2e tests of every package and of the root scripts, without a database     |
| `pnpm test:coverage`               | the same tests, one package after another; fails under the coverage thresholds      |
| `pnpm test:e2e`                    | Playwright, outside `pnpm test`: [`apps/web`](apps/web/README.md)                   |
| `pnpm size`                        | gzip size of the built web bundle against `.size-limit.json`; build first           |
| `pnpm audit:deps`                  | `high` and `critical` vulnerabilities in production dependencies; needs the network |
| `pnpm db:up`, `pnpm db:down`       | starts the dev PostgreSQL, Redis, S3; stops them and the backup app                 |

Integration tests of the API need a database: [`apps/api`](apps/api/README.md).

## 🔄 CI

GitHub Actions runs four parallel jobs on every push: `check` (lint, Stylelint, the docs check, the
format check, the build, the bundle size, the typecheck and the tests with coverage thresholds),
`integration` (the integration tests of the API and the backup app against PostgreSQL 16, Redis 7
and SeaweedFS services), `e2e` (the Playwright scenarios in Chromium on PostgreSQL and Redis; the
report and the traces of a failure are kept for 7 days) and `audit` (`pnpm audit:deps`). The
pre-commit hook runs ESLint, Stylelint and Prettier on the staged files via Husky and lint-staged.

Dependabot opens a weekly pull request per group of minor and patch updates of the npm packages and
the GitHub Actions, and one per major update (`.github/dependabot.yml`); it does not merge anything.
Dependabot alerts and security updates are switched on by hand in the repository settings.

CodeQL analyses the TypeScript and JavaScript of the repository, generated code and tests aside, on
a push to `main`, once a week and by hand (`.github/workflows/codeql.yml`). Secret scanning and push
protection are switched on by hand in the repository settings. The alerts of all three are on the
Security tab of the repository, for those who have access to it.
