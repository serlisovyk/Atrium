# Atrium

🏛️ A workspace for work and study: tasks, documents, chat and a personal planner in one place.

Atrium is a pnpm monorepo in strict TypeScript: a NestJS REST API on PostgreSQL, a Vite + React
single-page app, and a shared package of zod schemas that both sides validate against. The shared
base (layout, auth, utilities) is written once, and each module (kanban board, markdown editor,
chat, planner) lives on top of it. Today the repo holds that base: tooling, the API and web
skeletons and CI; the modules are planned.

## ✨ Features

- REST API under `/api/v1` with a generated OpenAPI document and Swagger UI
- Environment validation on startup: an invalid env stops the API and names every bad variable
- One error envelope for every failure, with stable codes the web app can branch on
- Health check that queries the database and answers `503` when it is down
- Web app that shows the API status, in a light and a dark theme
- One zod schema per contract, shared by the API and the web app
- _Planned:_ registration, login, profile, workspaces with roles and invites, the app shell
- _Planned:_ projects and a real-time kanban board, a personal planner that schedules tasks on a
  calendar, collaborative markdown documents with backlinks and a note graph, chat

## 🧰 Tech Stack

- Node.js 24
- pnpm workspaces
- TypeScript
- NestJS 11
- PostgreSQL 16
- Prisma 7
- zod, nestjs-zod
- Swagger / OpenAPI
- React 19 with the React Compiler
- Vite
- TanStack Query
- CSS Modules
- Vitest, Testing Library, Supertest
- ESLint, Stylelint, Prettier, Husky, lint-staged
- Docker Compose
- GitHub Actions

## 📁 Project Structure

```text
apps/
  api/                  NestJS REST API
    src/
      common/
        config/         ConfigModule, env schemas by domain, validateEnv, getEnv
        errors/         Global exception filter, error envelope
        prisma/         PrismaService, PrismaModule, generated client
      shared/
        constants/      API prefix and name, env defaults, Swagger paths
        setup/          setupApp (prefix, filter, pipes), setupSwagger
      modules/
        system/         Welcome and health endpoints
      main.ts           Bootstrap entry point
    prisma/             Prisma schema
    tests/              e2e tests over the app, integration tests on the database
  web/                  Vite + React SPA
    src/
      app/              App and providers
      features/
        health/         API status: request, query, component
      shared/
        styles/         Reset and design tokens of both themes
        testing/        Test helpers
packages/
  shared/               zod schemas, their types and constants: the API contract
ai/                     Agent docs: repo map, rules, decisions, workflow, plans
docker-compose.dev.yml  Dev PostgreSQL
```

## ⚙️ Environment Variables

The API reads `apps/api/.env` when it exists. `apps/api/.env.sample` lists every key with a
description as its value; create the file with real values:

```bash
DATABASE_URL=postgresql://atrium:atrium@localhost:5432/atrium
```

That URL points at the database of `pnpm db:up`. `NODE_ENV` (default `development`) and `PORT`
(default `3000`) are optional. The env is validated at startup: a missing or malformed value stops
the API at once and names every offending key, never its value.

## 🐳 Docker

Docker runs only the dev database: PostgreSQL 16 on port `5432`, with the user, the password and the
database all `atrium`, and its data in a named volume.

```bash
pnpm db:up
pnpm db:down
```

## 🚀 Scripts

Install dependencies:

```bash
pnpm install
```

Also installs the pre-commit hook and generates the Prisma client; it needs no database.

Build every package:

```bash
pnpm build
```

The apps run and test against the built `@atrium/shared`, so build once after a fresh clone and
after a change to the shared package.

Run in development mode:

```bash
pnpm dev
```

The API runs on `http://localhost:3000` in watch mode, the web app on `http://localhost:5173` and
proxies `/api` to the API.

Run the built API:

```bash
pnpm --filter @atrium/api start
```

Typecheck:

```bash
pnpm typecheck
```

Lint:

```bash
pnpm lint
pnpm lint:css
```

ESLint runs the strict type-checked rules of `typescript-eslint`; `pnpm lint:fix` fixes what it can.
Stylelint checks every CSS file.

Format:

```bash
pnpm format
pnpm format:check
```

Test:

```bash
pnpm test
```

Unit and e2e tests of every package, without a database.

Integration tests on the database of `DATABASE_URL`:

```bash
DATABASE_URL=postgresql://atrium:atrium@localhost:5432/atrium pnpm --filter @atrium/api test:integration
```

The tests do not read `apps/api/.env`: the variable comes from the shell.

## 🔄 CI

GitHub Actions runs on every push: lint, Stylelint, the format check, the build, the typecheck and
the tests, and in a second job the integration tests against a PostgreSQL 16 service. The pre-commit
hook runs ESLint, Stylelint and Prettier on the staged files via Husky and lint-staged.

## 🔌 API Endpoints

All routes are served under the global prefix `/api/v1`. Swagger UI is at `/docs`, the OpenAPI
document at `/openapi.json`.

### System

```text
GET /api/v1
GET /api/v1/health
```

`GET /api/v1/health` answers `200` with `{ "status": "ok", "timestamp": "<ISO>" }` when the database
answers and `503` when it does not.

## ❌ Error Format

Every error is answered in one envelope:

```json
{
  "error": {
    "code": "SERVICE_UNAVAILABLE",
    "message": "Database is unavailable"
  }
}
```

`code` is one of `VALIDATION_FAILED`, `BAD_REQUEST`, `UNAUTHORIZED`, `NOT_FOUND`, `CONFLICT`,
`SERVICE_UNAVAILABLE` and `INTERNAL`; an optional `details` carries field-level information. A
client error without a code of its own, such as a body over the size limit, keeps its status and
gets `BAD_REQUEST`. An
unexpected error is answered as `500` `INTERNAL` with a fixed message: no stack trace reaches the
client.

## 🧱 Architecture Notes

- `packages/shared` is the contract: the API validates and documents with its zod schemas, the web
  app parses responses with the same ones. An app never imports from another app.
- In the API, `common/` holds what NestJS instantiates (modules, providers, the filter) with what
  belongs to it; `shared/` holds code without DI. Features live in `modules/<name>/` as flat files
  with role suffixes.
- Services throw NestJS's own HTTP exceptions; the global `AllExceptionsFilter` maps their status to
  a code of the envelope.
- The web app keeps server state in TanStack Query and styles in CSS Modules with design tokens: no
  UI kit, no utility CSS framework.
- `AGENTS.md` is the entry point for AI agents; `ai/` holds the repo map, the rules, the decisions
  with their reasons and the workflow.
