# Agent Instructions

This is the canonical instruction file for **every** AI agent working in this repo. `CLAUDE.md` and
any other tool-specific entry point point here: keep shared knowledge in `ai/`, not duplicated per
tool.

## Project

Atrium is one workspace for work and study: a team keeps tasks and documents in one place, and each
member has a personal planner that lays their tasks out on a calendar automatically. It is an
umbrella project: the shared base (layout, auth, utilities) is written once, and the modules (kanban
board, markdown editor, planner) live on top of it. It is also a bachelor's qualification work
and the author's main portfolio project. Keep the code clean, practical and proportional: one
developer, a product that can be shown after every phase, finished modules over half-done ones.

A pnpm monorepo in strict TypeScript: `apps/web` is a Vite + React SPA, `apps/api` a NestJS REST API
on PostgreSQL, `packages/shared` holds the zod schemas both use. Most of it is still planned:
`ai/map.md` says what exists today.

- Tasks: the tracker (see "Tracker"), task ids `MY-<n>`
- Design: `ai/superpowers/specs/2026-12-04-atrium-design.md` (intent, phases, non-goals, security)

## Stack

| Area                | Choice                                                                        |
| ------------------- | ----------------------------------------------------------------------------- |
| Monorepo            | pnpm workspaces, no task runner                                               |
| Language            | TypeScript 6.0, strict                                                        |
| API                 | NestJS, REST + OpenAPI under `/api/v1`                                        |
| Validation          | zod schemas in `packages/shared`, used by forms and endpoints                 |
| Database            | PostgreSQL + Prisma 7                                                         |
| Frontend            | Vite, React 19, React Compiler                                                |
| Router              | TanStack Router, file-based routes with the Vite plugin                       |
| Server state        | TanStack Query; WebSocket events invalidate its cache                         |
| UI state            | Zustand, small UI state only                                                  |
| Styles              | own components + CSS Modules, no utility framework, no UI kit                 |
| Overlays            | native `<dialog>` and Popover API; Floating UI for positioning                |
| Tests               | Vitest with TDD; four or five Playwright scenarios                            |
| Logging             | nestjs-pino: JSON in production, pino-pretty in development                   |
| Real-time transport | Socket.IO gateway in `api`, Redis adapter                                     |
| Queues              | BullMQ on Redis: scheduled jobs, notifications, planner recalculation         |
| Documents           | CodeMirror 6, markdown-first; Yjs + Hocuspocus for collaboration _(proposed)_ |
| Drag-and-drop       | dnd-kit                                                                       |
| Markdown rendering  | react-markdown, no raw HTML; one renderer for every markdown text             |
| Note graph          | d3-force _(proposed)_                                                         |
| Interface languages | Ukrainian (primary) and English                                               |
| Runtime             | Node 24 or newer, pnpm pinned in `packageManager`                             |

This is the target stack, not what is installed: a part arrives with the task that needs it. A
_(proposed)_ row is the working choice of the design spec that the author has not confirmed: confirm
it in the plan of the phase that builds it.

## Read First

- `ai/map.md` (the index) and the map of your area in `ai/map/`: where the root tooling, packages,
  modules and folders live, what is still planned and what the project deliberately does **not**
  have. Read them before exploring the code from scratch.
- The rules of the area you touch, in `ai/rules/`: `architecture/` for the workspace boundaries and
  the layers of the API and the web app, `api.md` for validation, errors and responses,
  `database.md` for migrations and queries, `security/` for isolation, secrets and logs, `style/`
  for TypeScript, naming and imports, `react/` for components and server state, `css.md` for styles,
  `testing/` for tests and the test-first way of working, `scope.md` for what not to add without an
  explicit request. A folder lists its files in its `README.md`: open the file of your topic.
- `ai/rules/definition-of-done.md`: the gate before a change is handed over; `ai/rules/docs.md`: one
  fact one home, size limits, no history in docs.
- `ai/superpowers/` is the archive of past plans and specs: read only the plan or spec of the feature
  you change.

## Decisions

`ai/decisions/` records durable decisions and **why** they were made. Start from its `README.md` index
and read the records of what you touch before proposing to change or "restore" anything: rules say
what to do now, decisions say why. Reversing one means a new dated record, not editing the old one.
Propose a new record, without being asked, when a decision meets the criteria in that `README.md`.

## Workflow

`ai/workflow.md` is the end-to-end flow for a task: orient, plan (+ spec when behavior
changes), implement test-first, docs, verify, Definition of Done, self-review, report, author approval,
local merge into `main`.

The parts that never bend:

- Never commit task work directly on `main`: use a `my-<n>-<slug>` branch with an English slug, never
  the tracker's own branch name; one task is one branch and one worktree under
  `.claude/worktrees/`, its plan's tasks are commits on it (`ai/workflow.md`, "Parallel work").
- Write a **plan** for anything non-trivial, and a **spec** when observable behavior changes, under
  `ai/superpowers/`: one commit, before any code.
- **TDD**: the test is written first and seen failing, then committed together with the code that passes
  it (no separate `test:` commit), then the refactor; a bug starts with a test that reproduces it
  (`ai/rules/testing/`).
- Nothing is merged and no task is marked `Done` without the author's explicit approval.
- Merges happen locally into `main` (rebase, then fast-forward), then `main` is pushed. No pull
  requests, and never a force-push of `main` (decision `local-merge-without-pr`).
- Never bypass the pre-commit hook (`--no-verify`): it runs lint-staged; fix what it reports.
- Commits follow Conventional Commits in English, without a scope (`feat:`, `fix:`, `refactor:`,
  `test:`, `docs:`, `style:`, `build:`, `ci:`, `chore:`): specific, never `update` or `changes`.

Prompts to start agent sessions live in `ai/prompts/` (index in `ai/prompts/README.md`):
`orchestrator.md` runs up to three tasks from one session, `task.md` runs a single task. Tasks
follow `ai/task-template.md`.

## Tracker

The only place that names the tracker; everything else says "task" and "tracker" and links here.
Tasks follow `ai/task-template.md`.

- Linear, project **Atrium**, team `MY`; a task is `MY-<n>`.
- Labels: the area (`Frontend` / `Backend`) plus the type (`Feature`, `Improvement`, `Bug`, `Infra`,
  `AI`, `UI`, and `Auth` for auth work).
- A milestone is a stage, numbered in the order of work.
- Statuses: a new task is `Backlog`; then `Todo` (the author sets it when the task is ready to be
  taken), `In Progress` (the agent, when work actually starts), `In Review` (the agent, when it
  reports and stops at the author-approval gate), `Done` (the agent, after the author's approval,
  the merge and green checks on `main`).
- The branch is `my-<n>-<slug>`, from the lowercase task id and your own short English slug; the
  tracker's generated branch name is not used (it prepends a username and transliterates the title).

## Skills

Playbooks live in `ai/skills/` (plain Markdown, index in `ai/skills/README.md`). A playbook is written
once its pattern has been built and will repeat. If a change materially reshapes a pattern that has a
playbook, update it in the same change (`ai/rules/docs.md`).

## Working Principles

- Prefer small, focused changes.
- A feature lands where it belongs (`ai/rules/architecture/`): a contract both sides use in
  `packages/shared`, routes and logic in the feature's module of `apps/api`, screens in the feature's
  folder of `apps/web`. An app never imports from another app.
- The shared base is written once: a module reuses the layout, auth and utilities that exist, it does
  not bring its own copy.
- Every query on user or workspace data is scoped by the auth context (`ai/rules/security/`).
- Follow the existing folder structure, file naming and patterns.
- Do not add new abstractions unless they remove real duplication or clarify a boundary.
- Do not rewrite working code just to make it look different.
- If a request conflicts with these rules, follow the user's explicit request and mention the
  tradeoff.

## Project Defaults

- Package manager: `pnpm` (workspaces), never npm or yarn; the version is pinned in `packageManager`;
  keep `pnpm-lock.yaml`, no other lockfile. Node 24 or newer.
- Packages: `@atrium/shared`, `@atrium/api`, `@atrium/web`; an app depends on a package through
  `workspace:*`.
- TypeScript stays on 6.0.x until `typescript-eslint` supports a newer one. The strict flags live in
  `tsconfig.base.json`; every package extends it.
- Tooling configs live once in the repo root: ESLint flat config, Prettier (`.prettierrc`), Stylelint
  (`stylelint-config-standard`). `pnpm format` applies Prettier.
- Pre-commit: Husky runs lint-staged (`.lintstagedrc.json`): ESLint, Stylelint and Prettier on staged
  files; fix what it reports.
- Imports: relative inside a feature, a package area or a layer (at most two levels up); path aliases
  and package names across features and layers or deeper (`ai/rules/style/`).

## Commands

```bash
pnpm install         # install every workspace package and the Git hook
pnpm dev             # the dev script of every package, in parallel
pnpm build           # build every package
pnpm typecheck       # tsc --noEmit in every package
pnpm lint            # ESLint (lint:fix to auto-fix)
pnpm lint:css        # Stylelint on every CSS file
pnpm format          # apply Prettier (format:check to verify only)
pnpm test            # Vitest once, in every package that has tests
pnpm size            # gzip size of the built web bundle against its budget (after pnpm build)
pnpm audit:deps      # known high and critical vulnerabilities in production dependencies (needs the network; CI runs it)
pnpm db:up           # the dev PostgreSQL and Redis in Docker (db:down stops them)
pnpm demo:seed       # demo data on a migrated database, after pnpm build (--reset recreates it)
```

One package: `pnpm --filter @atrium/<name> <script>`.

## Language

- Chat with the author in Russian.
- Code, commit messages and `ai/` docs stay in English.
- Tasks are written in Russian, following `ai/task-template.md`.

## Verification

Run before handing over any change:

```bash
pnpm format:check
pnpm lint
pnpm lint:css
pnpm build
pnpm typecheck
pnpm test
```

- The build goes before the tests: an app runs and tests against the built `@atrium/shared`.
- If formatting was changed, run `pnpm format`; `pnpm lint:fix` fixes the lint findings it can.
- A change to an endpoint, a schema, a service or an error is also called by hand against a running
  server, the error cases included ("Manual API check" below): a green test run does not prove an
  endpoint works.
- A change to the web app is also used in the browser (`pnpm --filter @atrium/web dev`): desktop width
  and 390 px wide, keyboard and mouse, the light and the dark scheme. A green build does not prove a
  UI change works.
- If a check cannot be run, report that clearly. Do not claim the project works, tests or formats
  correctly unless the command ran successfully.

### Manual API check

It applies once `apps/api` exists (`ai/map/api/`). Every task runs its own server on its own port
and its own throwaway Postgres and Redis containers, with their own names and host ports; never the
author's server, database, `.env` or compose stack:

```bash
docker run -d --rm --name atrium-pg-my-<n> -e POSTGRES_USER=atrium -e POSTGRES_PASSWORD=atrium -e POSTGRES_DB=atrium -p <db-port>:5432 postgres:16-alpine
docker run -d --rm --name atrium-redis-my-<n> -p <redis-port>:6379 redis:7-alpine
PORT=<port> DATABASE_URL=postgresql://atrium:atrium@localhost:<db-port>/atrium REDIS_URL=redis://localhost:<redis-port> pnpm --filter @atrium/api dev
docker stop atrium-pg-my-<n> atrium-redis-my-<n>
```

Call the endpoints with curl, the happy path and the error cases, then stop the server and the
containers.
