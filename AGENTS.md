# Agent Instructions

The canonical file for **every** AI agent here; `CLAUDE.md` and other tool entry points point to it.
Shared knowledge lives in `ai/`. Chat with the author in Russian; tasks are Russian; code, commits
and `ai/` docs are English.

## Project

Atrium is one workspace for work and study: a team keeps tasks and documents in one place, and each
member has a personal planner that lays their tasks out on a calendar automatically. An umbrella
project: the shared base (layout, auth, utilities) is written once, the modules (kanban board,
markdown editor, planner) live on top. It is a bachelor's qualification work and the author's main
portfolio project: clean, practical, proportional code; one developer, a product that can be shown
after every phase, finished modules over half-done ones.

A pnpm monorepo in strict TypeScript: `apps/web` is a Vite + React SPA, `apps/api` a NestJS REST API
on PostgreSQL, `packages/shared` holds the zod schemas both use. Most of it is still planned:
`ai/map.md` says what exists today. Design: `ai/superpowers/specs/2026-12-04-atrium-design.md`.

## Stack

| Area                | Choice                                                                        |
| ------------------- | ----------------------------------------------------------------------------- |
| Monorepo            | pnpm workspaces, no task runner                                               |
| Language            | TypeScript 6.0, strict                                                        |
| API                 | NestJS, REST + OpenAPI under `/api/v1`                                        |
| Validation          | zod schemas in `packages/shared`, used by forms and endpoints                 |
| Database            | PostgreSQL + Prisma 7                                                         |
| Files               | S3-compatible storage: AWS S3; SeaweedFS in development and CI                |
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

A target stack, not what is installed: a part arrives with its task. A _(proposed)_ row is the
design spec's working choice, not confirmed by the author: confirm it in the plan of its phase.

## Read First

- `ai/map.md` and the map of your area in `ai/map/`: where things live, what is planned or absent.
- The rules of your area in `ai/rules/` (a folder lists its files in its `README.md`):
  `architecture/`, `api.md`, `database.md`, `security/`, `style/`, `react/`, `i18n.md`, `css.md`,
  `testing/`, `git.md`, `tooling.md`, `scope.md` (working principles, what not to add), `docs.md`
  (one fact one home, size limits), `definition-of-done.md` (the gate before handing over).
- `ai/superpowers/` is the archive of plans and specs: read only that of the feature you change.
- `ai/decisions/` records durable decisions and **why**: read those of what you touch (index in its
  `README.md`) before changing or "restoring" anything. Reversing one means a new dated record;
  propose a record, unasked, when a decision meets its criteria.
- Playbooks of repeating patterns: `ai/skills/` (reshaping a pattern updates its playbook); session
  prompts: `ai/prompts/`; tasks follow `ai/task-template.md`.

## Workflow

`ai/workflow.md` is the flow of a task. The parts that never bend (`ai/rules/git.md`):

- Never commit task work on `main`: a `my-<n>-<slug>` branch and worktree per task.
- A **plan** for anything non-trivial and a **spec** when behavior changes: one commit, before code.
  **TDD**: the test first, seen failing, committed together with its code.
- Nothing is merged or marked `Done` without the author's explicit approval; merges are local into
  `main`, no pull requests, no force-push of `main`.
- Never bypass the pre-commit hook (`--no-verify`); Conventional Commits, without a scope.

## Tracker

The only place that names the tracker; everything else says "task" and "tracker". Linear, project
**Atrium**, team `MY`; a task is `MY-<n>`; a milestone is a stage, numbered in the order of work.

- Labels: the area (`Frontend` / `Backend`) plus the type (`Feature`, `Improvement`, `Bug`, `Infra`,
  `AI`, `UI`, and `Auth` for auth work).
- Statuses: a new task is `Backlog`; then `Todo` (the author sets it when the task is ready to be
  taken), `In Progress` (the agent, when work actually starts), `In Review` (the agent, when it
  reports and stops at the author-approval gate), `Done` (the agent, after the author's approval,
  the merge and green checks on `main`).

## Verification

Run `pnpm verify` once before handing over a change, after the review fixes (`ai/workflow.md`, steps
6 and 8).

- It runs `format:check` and `lint` of the files changed against `main` (all files when the Prettier
  or ESLint config or version changed), `lint:css`, `docs:check` in parallel, then `build`,
  `typecheck` (full), `test` of the affected packages, in order; a step names what it took, a failed
  one prints its whole output. On `main` after a merge: `pnpm verify:full`, as CI does, with the
  coverage thresholds. One package: `pnpm --filter @atrium/<name> <script>`; scripts: `README.md`.
- A change to an endpoint, a schema, a service or an error is also called by hand
  (`ai/rules/testing/manual-api-check.md`); a change to the web app is also used in the browser
  (`pnpm --filter @atrium/web dev`) at desktop width and 390 px, keyboard and mouse, both schemes.
- A check that cannot be run is reported as such; never claim one passed unless its command did.
