# Repo Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development
> (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** A working Atrium monorepo: root tooling, the `ai/` agent docs, a shared package, an API
skeleton and a web skeleton that talk to each other, a dev database and CI.

**Architecture:** pnpm workspaces with tooling configs once in the root. `packages/shared` holds zod
schemas and is the contract between `apps/api` (NestJS, REST) and `apps/web` (Vite + React SPA). The
one vertical slice built here is a health check: the web page shows the API status, the API reports
the database status.

**Tech Stack:** Node 24, pnpm 12, TypeScript, ESLint, Prettier, Stylelint, Husky, Vitest, zod,
NestJS 11, Prisma 7, PostgreSQL 16, Vite, React 19, TanStack Query, CSS Modules, GitHub Actions.

**Spec:** `ai/superpowers/specs/2026-12-04-atrium-design.md`

This is the first of three phase 0 plans. Not in this plan: auth, workspaces, the app shell,
`packages/ui`, the router, `apps/collab`, Redis, production Dockerfiles. They arrive with the plans
that need them.

## Global Constraints

- Node `>=24` in `engines`; `packageManager` is `pnpm@12.3.4`; one lockfile; no task runner.
- Prettier, exactly:
  `{ "singleQuote": true, "semi": false, "printWidth": 85, "tabWidth": 2, "useTabs": false, "endOfLine": "auto" }`.
- TypeScript: `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`,
  `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, `isolatedModules`. No `any`, no `as`, no
  `@ts-ignore`.
- ESLint flat config with `defineConfig` and `globalIgnores`, `strictTypeChecked` +
  `stylisticTypeChecked`, `consistent-type-imports`, `eslint-config-prettier` last.
- Named exports only (config files that a tool requires to default-export are the exception). Files
  and folders in kebab-case. Role suffix in the singular: `health.service.ts`,
  `error-code.constant.ts`.
- No comments in code. No `../` imports: use aliases, a neighbor is `./name`.
- Commits: Conventional Commits without a scope, in English. A failing test is its own `test:`
  commit before the `feat:` commit.
- API errors use one envelope:
  `{ "error": { "code": "UPPER_SNAKE", "message": string, "details"?: unknown } }`.
- Env is read only in `config/`, validated at startup. `.env.sample` lists every key with a
  description as its value.
- Docs in `ai/` and code are in English.
- Package names: `@atrium/shared`, `@atrium/api`, `@atrium/web`.

## Review Focus

1. The API starts with a missing or malformed env variable: it must exit at once with a message that
   names the variable, not fail later on first use. Test in Task 4.
2. The database is down while the API runs: `GET /api/v1/health` answers `503` with the error
   envelope, it does not hang or crash. Test in Task 4.
3. A request to an unknown route or with a malformed JSON body: the answer is the error envelope,
   not the NestJS default shape. Test in Task 4.
4. The web app cannot reach the API, or gets a payload that does not match the schema: the page
   shows an error state, not a blank screen. Test in Task 5.
5. A fresh clone on Windows without Docker running: `pnpm install`, `pnpm build` and `pnpm test`
   pass; only `test:integration` needs the database. Check in Task 6.

---

### Task 1: Repository and root tooling (MY-390)

**Files:**

- Create: `package.json`, `pnpm-workspace.yaml`, `.gitignore`, `.prettierrc`, `.prettierignore`,
  `eslint.config.js`, `stylelint.config.js`, `tsconfig.base.json`, `.lintstagedrc.json`,
  `.husky/pre-commit`, `README.md`

**Interfaces:**

- Produces: root scripts `dev`, `build`, `typecheck`, `lint`, `lint:fix`, `lint:css`, `format`,
  `format:check`, `test`, `prepare`, `db:up`, `db:down`; `tsconfig.base.json` that every package
  extends.

- [ ] **Step 1: `git init` with `main` as the branch.**
- [ ] **Step 2: Write the root files.**
  - `package.json`: `name` `atrium`, `private`, `"type": "module"`, `packageManager` and `engines`
    from Global Constraints. Scripts: `build` = `pnpm -r build`, `typecheck` = `pnpm -r typecheck`,
    `test` = `pnpm -r test`, `dev` = `pnpm -r --parallel dev`, `lint` = `eslint .`, `lint:fix` =
    `eslint . --fix`, `lint:css` = `stylelint "**/*.css"`, `format` = `prettier . --write`,
    `format:check` = `prettier . --check`, `prepare` = `husky`, `db:up` =
    `docker compose -f docker-compose.dev.yml up -d`, `db:down` =
    `docker compose -f docker-compose.dev.yml down`. All tooling devDependencies live here, latest
    stable versions.
  - `pnpm-workspace.yaml`: `packages/*`, `apps/*`.
  - `.gitignore`: `node_modules/`, `.DS_Store`, `.env*` with `!.env.sample`, `dist`, `coverage`,
    `.claude/worktrees/`.
  - `.prettierignore`: `node_modules`, `pnpm-lock.yaml`, `dist`, `coverage`, `.claude`.
  - `eslint.config.js`: the Shelf-Backend config extended to `**/*.{ts,tsx}`, with
    `globalIgnores(['.claude', 'node_modules', '**/dist', '**/coverage'])`. Node globals for
    `apps/api` and config files, browser globals for `apps/web`.
  - `stylelint.config.js`: `stylelint-config-standard`, class names allowed in camelCase for CSS
    Modules.
  - `tsconfig.base.json`: the strict flags from Global Constraints, `target` `ESNext`, `module`
    `Preserve`, `moduleResolution` `bundler`, `moduleDetection` `force`, `skipLibCheck`,
    `resolveJsonModule`, `noEmit`.
  - `.lintstagedrc.json`: `*.{js,ts,tsx}` → `eslint --fix`, `prettier --write`; `*.css` →
    `stylelint --fix`, `prettier --write`; `*.{html,json,md,yml}` → `prettier --write`.
  - `.husky/pre-commit`: `pnpm exec lint-staged`.
  - `README.md`: the title and one line; the full README is Task 6.
- [ ] **Step 3: Verify.** Run `pnpm install`, `pnpm format:check`, `pnpm lint`. Expected: all
      exit 0.
- [ ] **Step 4: Commit** as `build: set up the pnpm workspace and root tooling`.

### Task 2: Agent docs (MY-391)

**Files:**

- Create: `AGENTS.md`, `CLAUDE.md`, `ai/map.md`, `ai/workflow.md`, `ai/linear-task-template.md`
- Create: `ai/prompts/README.md`, `ai/prompts/orchestrator.md`, `ai/prompts/task.md`
- Create: `ai/rules/architecture.md`, `api.md`, `security.md`, `style.md`, `react.md`, `css.md`,
  `testing.md`, `scope.md`, `docs.md`, `definition-of-done.md`
- Create: `ai/skills/README.md`, `ai/decisions/README.md` and the records below,
  `ai/superpowers/plans/README.md`, `ai/superpowers/specs/README.md`

**Sources to adapt (read them, do not copy blindly):** the frame (`AGENTS.md`, `CLAUDE.md`,
`map.md`, `workflow.md`, `prompts/`, `skills/README.md`, `decisions/README.md`,
`superpowers/*/README.md`, `rules/docs.md`, `scope.md`, `css.md`, `definition-of-done.md`,
`testing.md`) from `C:\Users\User\Desktop\Проекты\ljsf`; `rules/api.md`, `security.md`, `style.md`,
`architecture.md` and `linear-task-template.md` from `C:\Users\User\Desktop\Проекты\Shelf-Backend`;
`rules/react.md` from `C:\Users\User\Desktop\Проекты\Quotes-Frontend`.

**Interfaces:**

- Produces: the `## Verification` list in `AGENTS.md`, which every later task runs:
  `pnpm format:check`, `pnpm lint`, `pnpm lint:css`, `pnpm typecheck`, `pnpm test`, `pnpm build`.

- [ ] **Step 1: Write the frame files** with Atrium's facts: the project paragraph from the spec's
      Intent, the stack table from the spec, the commands from Task 1, language rule (chat and
      Linear issues in Russian; code, commits and `ai/` in English).
- [ ] **Step 2: Write the rules.** Adaptations that differ from the sources:
  - `architecture.md`: the layout `apps/web`, `apps/api`, `packages/shared`; dependency direction
    `apps → packages`, never between apps; `apps/web` is feature-first (`src/app`,
    `src/features/<name>`, `src/shared`); `apps/api` is modules by feature (`src/modules/<name>`,
    `src/config`, `src/db`, `src/lib`).
  - `api.md`: NestJS instead of Elysia; zod schemas from `@atrium/shared` instead of TypeBox; prefix
    `/api/v1`; the error envelope and `ERROR_CODE`.
  - `react.md`: SPA rules instead of Next rules: TanStack Query owns server state, components never
    call `fetch`, a feature's service validates responses with the shared schema, React Compiler so
    no manual `useMemo`, `useCallback` or `memo`, one component per file.
  - `css.md`: CSS Modules, design tokens as custom properties, no utility framework, no UI kit.
  - `testing.md`: Vitest, test-first with a separate `test:` commit; Playwright only for the flows
    the spec lists.
  - `linear-task-template.md`: project `Atrium`, team `MY`, area labels `Frontend` / `Backend`, type
    labels `Feature` / `Improvement` / `Bug` / `Infra` / `AI` / `UI` / `Auth`, milestones
    `1. Фундамент`, `2. Задачи`, `3. Планировщик`, `4. Документы`, `5. Чат`, `6. Расширения`; the
    «Проверка» checklist is the Verification list.
  - `map.md`: what exists after Task 1, everything else marked `_planned_`.
- [ ] **Step 3: Write the decision records**, each dated 2026-12-04 in the `Context` / `Decision` /
      `Consequences` format, about 30 lines, with the rejected alternative and its reason taken from
      the spec's Approaches and Stack sections:
  - `monorepo-with-backend-inside` (accepted)
  - `pnpm-workspaces-without-task-runner` (accepted)
  - `vite-react-spa-over-nextjs` (accepted)
  - `rest-and-openapi` (accepted)
  - `zod-schemas-in-shared-package` (accepted)
  - `prisma-orm` (accepted)
  - `own-components-and-css-modules` (accepted)
  - `tanstack-query-for-server-state` (accepted)
  - `vitest-tdd-and-limited-e2e` (accepted)
  - `local-merge-without-pr` (accepted)
  - `tanstack-router` (accepted (not implemented))
  - `own-jwt-auth` (accepted (not implemented))
  - `markdown-first-editor` (accepted (not implemented))
  - `hand-written-planner-algorithm` (accepted (not implemented))
- [ ] **Step 4: Verify.** `pnpm format:check` exits 0. `ai/map.md` is at most 150 lines. Every file
      named in `AGENTS.md` "Read First" exists. No record or rule mentions Next.js, Tailwind, Elysia
      or Drizzle as something Atrium uses.
- [ ] **Step 5: Commit** as `docs: add agent instructions, rules and decision records`.

### Task 3: `packages/shared` (MY-392)

**Files:**

- Create: `packages/shared/package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`
- Create: `packages/shared/src/index.ts`, `src/error/error-code.constant.ts`,
  `src/error/error.schema.ts`, `src/health/health.schema.ts`
- Test: `packages/shared/src/error/error.schema.test.ts`, `src/health/health.schema.test.ts`

**Interfaces:**

- Produces:
  - `ERROR_CODE`: an `as const` object with `VALIDATION_FAILED`, `UNAUTHORIZED`, `NOT_FOUND`,
    `CONFLICT`, `SERVICE_UNAVAILABLE`, `INTERNAL`; type `ErrorCode`.
  - `errorResponseSchema`: `{ error: { code: string, message: string, details?: unknown } }`; type
    `ErrorResponse`.
  - `healthResponseSchema`: `{ status: 'ok', database: 'up' }`; type `HealthResponse`.
- Packaging: `"type": "module"`; `exports["."]` has `types` → `./src/index.ts` and `default` →
  `./dist/index.js`. `build` is a Vite library build to ESM with `zod` external. Consumers typecheck
  against the source and run the built file.

- [ ] **Step 1: Write the failing tests.**

```ts
test('errorResponseSchema accepts an envelope without details', () => {
  const parsed = errorResponseSchema.parse({
    error: { code: ERROR_CODE.NOT_FOUND, message: 'Not found' },
  })
  expect(parsed.error.code).toBe('NOT_FOUND')
})

test('errorResponseSchema rejects an envelope without a code', () => {
  expect(errorResponseSchema.safeParse({ error: { message: 'x' } }).success).toBe(
    false,
  )
})

test('healthResponseSchema accepts the healthy payload', () => {
  expect(healthResponseSchema.parse({ status: 'ok', database: 'up' })).toEqual({
    status: 'ok',
    database: 'up',
  })
})

test('healthResponseSchema rejects an unknown database state', () => {
  expect(
    healthResponseSchema.safeParse({ status: 'ok', database: 'down' }).success,
  ).toBe(false)
})
```

- [ ] **Step 2: Run** `pnpm --filter @atrium/shared test`. Expected: FAIL, the modules do not exist.
      Commit as `test: cover the shared error and health schemas`.
- [ ] **Step 3: Implement** the constant and the two schemas, export them and their types from
      `src/index.ts`.
- [ ] **Step 4: Run** `pnpm --filter @atrium/shared test`, then `typecheck` and `build`. Expected:
      PASS, and `dist/index.js` exists.
- [ ] **Step 5: Update `ai/map.md`**, then commit as
      `feat: add the shared package with error and health schemas`.

### Task 4: `apps/api` skeleton (MY-393)

**Files:**

- Create: `apps/api/package.json`, `tsconfig.json`, `nest-cli.json`, `.swcrc`, `vitest.config.ts`,
  `.env.sample`, `prisma.config.ts`, `prisma/schema.prisma`
- Create: `apps/api/src/main.ts`, `src/app.module.ts`, `src/config/env.config.ts`,
  `src/config/index.ts`
- Create: `apps/api/src/db/prisma.service.ts`, `src/db/db.module.ts`
- Create: `apps/api/src/lib/errors/app.error.ts`, `src/lib/errors/error.filter.ts`,
  `src/lib/errors/index.ts`
- Create: `apps/api/src/modules/health/health.module.ts`, `health.controller.ts`,
  `health.service.ts`
- Create: `docker-compose.dev.yml` (repo root)
- Test: `apps/api/src/config/env.config.test.ts`, `apps/api/tests/health.e2e.test.ts`,
  `apps/api/tests/database.integration.test.ts`

**Interfaces:**

- Consumes: `ERROR_CODE`, `healthResponseSchema`, `HealthResponse` from `@atrium/shared`.
- Produces:
  - `loadEnv(source: Record<string, string | undefined>): Env`, where `Env` is
    `{ NODE_ENV: 'development' | 'test' | 'production', PORT: number, DATABASE_URL: string }`.
    `PORT` defaults to `3000`. On invalid input it throws an `Error` whose message contains every
    offending key.
  - `class AppError extends Error` with `code: ErrorCode`, `status: number`, `details?: unknown`;
    subclasses `NotFoundError` (404), `ServiceUnavailableError` (503).
  - `PrismaService.isDatabaseUp(): Promise<boolean>`: runs `SELECT 1`, returns `false` on any
    failure.
  - `HealthService.check(): Promise<HealthResponse>`: throws `ServiceUnavailableError` when the
    database is down.
  - HTTP: `GET /api/v1/health` → `200` `{ "status": "ok", "database": "up" }`; Swagger UI at
    `/docs`, the document at `/openapi.json`.
- Build decisions:
  - The package has no `"type"` field: Nest CLI with the SWC builder emits CommonJS to `dist`, and
    Node 24 loads the ESM `@atrium/shared` through `require`.
  - `tsconfig.json` extends the base and adds `experimentalDecorators` and `emitDecoratorMetadata`;
    `typecheck` is `tsc --noEmit`.
  - Aliases `@config`, `@db/*`, `@lib/*`, `@modules/*` are declared in `tsconfig.json` `paths` and
    mirrored in `.swcrc` and `vitest.config.ts`. Vitest uses `unplugin-swc` so decorator metadata
    works in tests.
  - zod schemas reach OpenAPI through `nestjs-zod`.
  - Prisma 7 with `@prisma/adapter-pg`; the schema has the datasource and generator only, no models
    yet.
  - `docker-compose.dev.yml`: `name: atrium`, one service `postgres:16-alpine` with a `pg_isready`
    healthcheck, a named volume, port `5432`.
  - Scripts: `dev`, `build`, `start`, `typecheck`, `test`, `test:watch`, `test:integration`. `test`
    excludes `*.integration.test.ts`.
- Add a decision record `2026-12-04-nest-decorator-metadata.md`: why `apps/api` enables decorator
  metadata and emits CommonJS while the rest of the repo is ESM-only.

- [ ] **Step 1: Write the failing tests.**

```ts
test('loadEnv applies the default port', () => {
  const env = loadEnv({
    NODE_ENV: 'test',
    DATABASE_URL: 'postgresql://u:p@localhost:5432/atrium',
  })
  expect(env.PORT).toBe(3000)
})

test('loadEnv names every invalid variable', () => {
  expect(() => loadEnv({ NODE_ENV: 'test', PORT: 'abc' })).toThrow(
    /PORT[\s\S]*DATABASE_URL|DATABASE_URL[\s\S]*PORT/,
  )
})
```

In `tests/health.e2e.test.ts`, build the app from `AppModule` with `PrismaService` overridden by a
stub whose `isDatabaseUp` result the test controls, apply the same prefix, filter and pipes as
`main.ts`, and request it with `supertest`:

```ts
test('GET /api/v1/health answers ok when the database is up', async () => {
  const response = await request(server).get('/api/v1/health')
  expect(response.status).toBe(200)
  expect(healthResponseSchema.parse(response.body)).toEqual({
    status: 'ok',
    database: 'up',
  })
})

test('GET /api/v1/health answers 503 with the envelope when the database is down', async () => {
  const response = await request(server).get('/api/v1/health')
  expect(response.status).toBe(503)
  expect(response.body.error.code).toBe('SERVICE_UNAVAILABLE')
})

test('an unknown route answers 404 with the envelope', async () => {
  const response = await request(server).get('/api/v1/missing')
  expect(response.status).toBe(404)
  expect(response.body).toEqual({
    error: { code: 'NOT_FOUND', message: expect.any(String) },
  })
})

test('a malformed JSON body answers 400 with the envelope', async () => {
  const response = await request(server)
    .post('/api/v1/health')
    .set('Content-Type', 'application/json')
    .send('{"broken"')
  expect(response.status).toBe(400)
  expect(response.body.error.code).toBe('VALIDATION_FAILED')
})

test('an unexpected error answers 500 without a stack trace', async () => {
  const response = await request(server).get('/api/v1/health')
  expect(response.status).toBe(500)
  expect(response.body).toEqual({
    error: { code: 'INTERNAL', message: expect.any(String) },
  })
})
```

The last test makes the stub's `isDatabaseUp` throw. In `tests/database.integration.test.ts`: a real
`PrismaService` connected to `DATABASE_URL` returns `true` from `isDatabaseUp()`.

- [ ] **Step 2: Run** `pnpm --filter @atrium/api test`. Expected: FAIL, the modules do not exist.
      Commit as `test: cover api env loading, health and the error envelope`.
- [ ] **Step 3: Implement** the files above. `main.ts` calls `loadEnv(process.env)` before creating
      the app, sets the global prefix `api/v1`, registers the error filter globally and mounts
      Swagger. The filter maps `AppError` by its own fields, a NestJS `HttpException` by status
      (`404` → `NOT_FOUND`, `400` → `VALIDATION_FAILED`, `401` → `UNAUTHORIZED`, `409` →
      `CONFLICT`), and anything else to `500` `INTERNAL` with a fixed message.
- [ ] **Step 4: Run** `pnpm --filter @atrium/api test` and `typecheck`. Expected: PASS.
- [ ] **Step 5: Verify the real process.** `pnpm db:up`, copy `.env.sample` to `.env` with real
      values, `pnpm --filter @atrium/api build`, `pnpm --filter @atrium/api start`. Then
      `curl -i http://localhost:3000/api/v1/health` → `200` with `{"status":"ok","database":"up"}`;
      `pnpm --filter @atrium/api test:integration` → PASS; `pnpm db:down` and curl again → `503`
      with the envelope; start once with `DATABASE_URL` removed → the process exits with a message
      naming `DATABASE_URL`. If the built app cannot load `@atrium/shared`, stop and report: the
      module-format decision needs the author.
- [ ] **Step 6: Update `ai/map.md`** (modules, endpoints, env, scripts), then commit as
      `feat: add the api skeleton with health check and error envelope`.

### Task 5: `apps/web` skeleton (MY-394)

**Files:**

- Create: `apps/web/package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`,
  `index.html`
- Create: `apps/web/src/main.tsx`, `src/app/app.tsx`, `src/app/providers.tsx`
- Create: `apps/web/src/shared/styles/reset.css`, `src/shared/styles/tokens.css`
- Create: `apps/web/src/features/health/health.service.ts`, `health.query.ts`, `health-status.tsx`,
  `health-status.module.css`, `index.ts`
- Test: `apps/web/src/features/health/health.service.test.ts`, `health-status.test.tsx`

**Interfaces:**

- Consumes: `healthResponseSchema`, `HealthResponse` from `@atrium/shared`; `GET /api/v1/health`.
- Produces:
  - `fetchHealth(): Promise<HealthResponse>`: requests the relative URL `/api/v1/health`, throws on
    a non-2xx status and on a payload that fails the schema.
  - `useHealthQuery()`: a TanStack Query hook with the key `['health']`.
  - `HealthStatus`: renders `API: ok` on success, `API: checking…` while pending, `API: unavailable`
    on error.
- Build decisions:
  - `"type": "module"`, React 19, React Compiler through the Babel plugin.
  - The dev server runs on `5173` and proxies `/api` to `http://localhost:3000`, so the browser
    always talks to its own origin.
  - Aliases `@app/*`, `@features/*`, `@shared/*` in `tsconfig.json` `paths`, mirrored in
    `vite.config.ts`.
  - Vitest with `jsdom` and Testing Library.
  - `tokens.css` defines color, spacing, radius and font custom properties for a light and a dark
    theme (`prefers-color-scheme`); components use only tokens.
  - No router yet: `App` renders the `HealthStatus` placeholder. The router comes with the app-shell
    plan.

- [ ] **Step 1: Write the failing tests.** Stub `fetch` with `vi.stubGlobal`.

```ts
test('fetchHealth returns the parsed payload', async () => {
  stubFetch(200, { status: 'ok', database: 'up' })
  await expect(fetchHealth()).resolves.toEqual({ status: 'ok', database: 'up' })
})

test('fetchHealth rejects on a 503 answer', async () => {
  stubFetch(503, {
    error: { code: 'SERVICE_UNAVAILABLE', message: 'Database is down' },
  })
  await expect(fetchHealth()).rejects.toThrow()
})

test('fetchHealth rejects a payload that does not match the schema', async () => {
  stubFetch(200, { status: 'fine' })
  await expect(fetchHealth()).rejects.toThrow()
})
```

```tsx
test('HealthStatus shows ok when the api answers', async () => {
  stubFetch(200, { status: 'ok', database: 'up' })
  renderWithProviders(<HealthStatus />)
  expect(await screen.findByText('API: ok')).toBeInTheDocument()
})

test('HealthStatus shows unavailable when the request fails', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
  renderWithProviders(<HealthStatus />)
  expect(await screen.findByText('API: unavailable')).toBeInTheDocument()
})
```

`renderWithProviders` wraps the tree in a `QueryClientProvider` whose client has `retry: false`; it
lives in `apps/web/src/shared/testing/render-with-providers.tsx`, and `stubFetch(status, body)` next
to it.

- [ ] **Step 2: Run** `pnpm --filter @atrium/web test`. Expected: FAIL, the modules do not exist.
      Commit as `test: cover the web health feature`.
- [ ] **Step 3: Implement** the files above.
- [ ] **Step 4: Run** `pnpm --filter @atrium/web test`, `typecheck`, `build`, and `pnpm lint:css`.
      Expected: PASS.
- [ ] **Step 5: Verify by hand.** With the database and the API running,
      `pnpm --filter @atrium/web dev`, open `http://localhost:5173`: the page shows `API: ok`. Stop
      the API and reload: `API: unavailable`. Check both color schemes.
- [ ] **Step 6: Update `ai/map.md`**, then commit as
      `feat: add the web skeleton with the api health status`.

### Task 6: CI and README (MY-395)

**Files:**

- Create: `.github/workflows/ci.yml`
- Modify: `README.md`, `ai/map.md`

- [ ] **Step 1: Write `ci.yml`.** `on: push`, `permissions: contents: read`, `concurrency`
      `ci-${{ github.ref }}` with cancel-in-progress, env `HUSKY: 0`. Job `check` on Node 24 with
      pnpm: `pnpm install --frozen-lockfile` → `pnpm lint` → `pnpm lint:css` → `pnpm format:check` →
      `pnpm build` → `pnpm typecheck` → `pnpm test`. Job `integration`: a `postgres:16-alpine`
      service with a healthcheck, `DATABASE_URL` pointing at it, `pnpm install --frozen-lockfile` →
      `pnpm build` → `pnpm --filter @atrium/api test:integration`.
- [ ] **Step 2: Write `README.md`** in the author's style: title, one line with an emoji,
      `## ✨ Features`, `## 🧰 Tech Stack`, `## 📁 Project Structure` (a `text` block),
      `## ⚙️ Environment Variables`, `## 🚀 Scripts` (one `###` per command), `## 🔄 CI`,
      `## 🔌 API Endpoints`, `## 🧱 Architecture Notes`, links to `AGENTS.md` and `ai/`. Features
      that are not built yet are listed as planned.
- [ ] **Step 3: Verify from a clean state.** Stop Docker's database (`pnpm db:down`), delete every
      `node_modules` and `dist`, then run `pnpm install --frozen-lockfile`, `pnpm build`, and the
      whole Verification list from `AGENTS.md`. Expected: all exit 0 without a database.
- [ ] **Step 4: Commit** as `ci: add the check and integration workflow` and
      `docs: write the README`.
