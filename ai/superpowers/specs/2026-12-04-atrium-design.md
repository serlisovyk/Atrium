# Atrium: project design

Date: 2026-12-04 · Status: approved by the author on 2026-12-04

Marks: **[author]** is a decision the author made. **[proposed]** is Claude's call that the author
has not discussed and may change.

## Intent

Atrium is one workspace for work and study: a team keeps tasks, documents and chat in one place
instead of Slack + Jira + Notion, and each member has a personal planner that lays their tasks out
on a calendar automatically.

It serves two purposes at once **[author]**:

1. A bachelor's qualification work (NTU "Dnipro Polytechnic", specialty 122, defense in June 2027).
2. The main portfolio project for full-stack interviews, with the hardest and most visible parts on
   the frontend.

It is also an umbrella project **[author]**: instead of several pet projects that each repeat the
layout, auth and utilities, the shared base is written once and the modules (kanban with
drag-and-drop, an Obsidian-like markdown editor, chat, planner) live on top of it. Each module should
cover about 80% of what a separate pet project would.

## Goals

- A product that can be shown after every phase.
- Phases 1–5 done by the end of May 2027, phase 6 by the end of June.
- Two mathematical parts for section 2.2 of the thesis guidelines: the auto-scheduling algorithm
  (primary, hand-written) and the force-directed layout of the note graph (secondary).
- Real-time wherever it is natural: board, documents, chat, presence.
- A clean monorepo with shared packages.

## Non-goals

- Offline mode and local-first storage **[author]**.
- A mobile app (responsive web only).
- Own WebRTC. Calls are phase 7 through LiveKit.
- External calendar sync, AI features, billing, SSO.
- A WYSIWYG editor in the Notion style: the editor is markdown-first **[author]**.
- A public demo deployment: postponed by the author, local Docker Compose only for now **[author]**.
- The thesis paper and the presentation: prepared separately, outside this project **[author]**.

## Anti-goals

- Six modules each finished to 60%. Four finished ones are better.
- Looking like a tutorial clone.
- Modules that duplicate each other's layout, auth or utilities.
- A moment when nothing can be shown because everything is in progress.

## Constraints

- Hand the work to the supervisor around 2027-05-20.
- One developer, about 15 hours a week, about 360 hours of code until the end of May.
- No thesis topic and no supervisor yet **[author]**. This is a base sketch: once the topic is
  agreed, the emphasis (for example, the weight of the planner) may shift.
- All code is written from scratch. Practices, rules and the AI scaffolding come from the author's
  other projects **[author]**.
- Thesis guidelines that shape the code: information-security requirements (1.5.2), mathematical
  methods with formulas (2.2), system structure and database structure (2.4), a commented code
  listing of 10–25 pages in an appendix. The interface must be available in Ukrainian.

## Approaches

Repository and backend:

| Approach                                                             | Trade-off                                                                                                     | Outcome             |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------- |
| Monorepo: web app + NestJS API + collab server, shared packages      | Familiar stack, a real backend, WebSocket and background jobs fit naturally; more infrastructure at the start | **Chosen [author]** |
| Next.js only (Server Actions, Route Handlers) plus a small WS server | Less code; the backend dissolves into the frontend and Next holds long-lived sockets poorly                   | Rejected            |
| Backend as a service (Supabase, Liveblocks, Convex)                  | Fast; removes exactly what the project should show                                                            | Rejected            |

Frontend:

| Approach           | Trade-off                                                                                                                      | Outcome             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------ | ------------------- |
| Vite + React SPA   | Fits an app behind a login with real-time everywhere; the browser talks to the API directly; no SSR                            | **Chosen [author]** |
| Next.js App Router | Present in most vacancies; here it becomes a proxy layer, auth lives in two places, and live modules still need a client cache | Rejected            |

Editor: CodeMirror 6 (markdown as text with live preview) over Tiptap (WYSIWYG) **[author]**.

## Architecture

```text
apps/
  web       Vite + React 19 SPA
  api       NestJS: REST + OpenAPI, auth, roles, WebSocket gateway, background workers
  collab    Hocuspocus server for collaborative documents (Yjs)
packages/
  shared    zod schemas, types and constants used by web and api
  ui        own components with CSS Modules
  planner   the scheduling algorithm as a pure function, with its tests   [proposed]
ai/         agent docs: map, workflow, rules, decisions, prompts, skills, plans and specs
```

Tooling configs (ESLint, Prettier, lint-staged, base tsconfig) live once in the repo root, as in
ljsf **[proposed]**.

### Stack

| Area                | Choice                                                                          | Mark       |
| ------------------- | ------------------------------------------------------------------------------- | ---------- |
| Monorepo            | pnpm workspaces, no task runner                                                 | [author]   |
| Backend location    | `apps/api` in the same repo (one language and runtime everywhere, unlike Shelf) | [author]   |
| API                 | REST + OpenAPI                                                                  | [author]   |
| Validation          | zod schemas in `packages/shared`, used by forms and endpoints                   | [author]   |
| Database            | PostgreSQL + Prisma 7                                                           | [author]   |
| Frontend            | Vite, React 19, React Compiler                                                  | [author]   |
| Router              | TanStack Router, file-based routes with the Vite plugin (over React Router)     | [author]   |
| Server state        | TanStack Query; WebSocket events patch its cache                                | [author]   |
| UI state            | Zustand, small UI state only                                                    | [proposed] |
| Styles              | own components + CSS Modules, no Tailwind, no UI kit                            | [author]   |
| Overlays            | native `<dialog>` and Popover API; Floating UI for positioning only             | [proposed] |
| Tests               | Vitest with TDD; four or five Playwright scenarios                              | [author]   |
| Real-time transport | Socket.IO gateway in `api`, Redis adapter                                       | [proposed] |
| Queues              | BullMQ on Redis: schedule recalculation, notifications                          | [proposed] |
| Documents           | Yjs + Hocuspocus, state stored in Postgres, a markdown snapshot on save         | [proposed] |
| Drag-and-drop       | dnd-kit                                                                         | [proposed] |
| Note graph          | d3-force                                                                        | [proposed] |
| Interface languages | Ukrainian (primary) and English                                                 | [proposed] |
| Runtime             | Node 24 or newer, pnpm pinned in `packageManager`                               | [author]   |

### Conventions carried over from the author's projects

- Process: Linear (team MY), branches `my-<n>-<slug>`, a worktree per task, plan and spec in one
  commit before code, a stop at the author's approval, local rebase and fast-forward into `main`,
  no pull requests.
- Commits: Conventional Commits without a scope.
- Formatting and linting: the author's Prettier config (`singleQuote`, no semicolons, width 85),
  ESLint flat config with `strictTypeChecked`, Husky + lint-staged.
- TypeScript: `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, no `any`, no `as`,
  aliases instead of `../`, named exports only, kebab-case files, a singular role suffix
  (`task.service.ts`), no comments in code.
- Backend: modules by feature, a thin controller, a service without HTTP, one error envelope
  `{ error: { code, message, details } }` with `AppError` classes, env read only through a validated
  `config/`, `.env.sample` with descriptions.
- Docker and CI as in Quotes: `node:24-alpine`, multi-stage builds, a non-root user, healthchecks,
  a separate dev compose file, GitHub Actions on push.

Known friction for the builder: NestJS dependency injection needs `emitDecoratorMetadata`, which
conflicts with `verbatimModuleSyntax` and with the `consistent-type-imports` lint rule for injected
classes. The `api` tsconfig and lint config need an explicit, documented exception.

## Security (guidelines section 1.5.2)

- Own JWT as in Shelf-Backend: access token in memory, refresh token in an httpOnly cookie, only its
  hash stored, rotation and reuse detection; argon2 password hashes **[author]**.
- Workspace roles: owner, admin, member, guest. A guest sees only the projects they were added to
  **[proposed]**.
- Another user's or another workspace's record answers `404`, never `403` **[author's convention]**.
- Access is checked on every API request, on joining a WebSocket room and on opening a document in
  `collab`.
- Rate limiting on auth endpoints, an audit log of key actions, scheduled `pg_dump` backups
  **[proposed]**.
- The detailed access model for documents and chat channels is deferred to phases 5 and 6
  **[author]**.

## Phases

A phase closes only when it can be shown. Hour estimates are rough.

### Phase 1. Foundation (done)

- Monorepo, root tooling, `ai/` scaffolding, `AGENTS.md`, CI.
- The shared package, the API and web skeletons, the dev database.

### Phase 2. Account and workspaces (about 100 h, December to January)

- `packages/ui` base: tokens, themes (light and dark), the components.
- Registration, login, logout, refresh, the account page.
- Workspaces with roles, invite links, a server admin, an audit log.
- App shell: sidebar, header, workspace switcher, language and theme.

Details: `2026-12-04-account-and-workspaces-design.md`. In Linear the phase is milestones 2 to 7, one
per slice, each holding small issues (decision `small-issues-one-branch`).

### Phase 3. Tasks (about 100 h, December to early February)

- Projects inside a workspace.
- Kanban: configurable columns, drag-and-drop of cards and columns, order by fractional indexes.
- Task: title, markdown description, assignee, deadline, time estimate, priority, labels, comments.
- Board changes reach everyone in real time; optimistic updates.
- A list view with filters.
- Grown on 2026-12-07 **[author]**: statuses with categories, subtasks, task history, sprints with
  story points, velocity and burndown, time tracking, task templates.

Details: `2026-12-07-tasks-design.md`. In Linear the phase is milestones 9 to 17.

### Phase 4. Personal planner (about 55 h, March to mid-April)

- A personal calendar with day and week views.
- Working hours and fixed events, created by hand in the app.
- Auto-scheduling: the user's tasks from all their workspaces (estimate, deadline, priority) are
  placed as blocks into free slots.
- Manual correction by dragging; a block moved by hand is pinned and survives rescheduling.
- A "reschedule" button and automatic recalculation when tasks change.
- A warning when a task does not fit before its deadline.
- The calendar belongs to the user and is private **[proposed]**.
- A block has a status: planned, done, skipped. Only the remainder of a task (estimate minus done
  blocks) is rescheduled. Recalculation never moves pinned, done or currently running blocks
  **[proposed]**.

The algorithm, hand-written without solver libraries **[author]**; its shape is **[proposed]**:

1. Free time is working hours minus fixed events and pinned blocks, in 15-minute steps.
2. Tasks are ordered by a weighted score (urgency by deadline times priority) and placed greedily
   into the earliest fitting slots; long tasks split into chunks of at least 30 minutes.
3. Local search (swaps and shifts) improves the objective: weighted lateness, a penalty for
   splitting, a penalty for context switches.
4. For the thesis: a comparison with the greedy-only baseline on test sets.

### Phase 5. Documents (about 60 h, mid-April to May)

- A document tree in a workspace.
- CodeMirror 6 editor: markdown as text, live preview, code highlighting.
- Collaborative editing with cursors and presence.
- `[[Links]]` to documents with autocomplete; links to tasks.
- A backlinks panel.
- A note graph: global for the workspace and local around the current note.

**Checkpoint: phases 1–5 are the minimum for the defense.**

### Phase 6. Chat (about 40 h, May)

- Channels per workspace and per project, direct messages.
- Threads, mentions, unread counters.
- Messages in markdown, rendered by the same renderer as documents.
- In-app notifications: mentions, task assignments, thread replies.

### Phase 7. Extensions (after the defense, or if time remains)

Calls through LiveKit, global search, file attachments, Google Calendar sync, a project analytics
dashboard, GitHub OAuth, a public demo deployment, showing availability to teammates.

## Testing

- Vitest, test-first: the planner algorithm, the link parser, fractional indexes, utilities,
  services.
- API integration tests against Postgres in Docker.
- Playwright for the few flows that unit tests cannot cover: login, moving a card on the board,
  auto-scheduling, collaborative editing in two tabs.

## Left to the builder

- The database schema, endpoint and event names.
- Small libraries inside the chosen stack.
- Visual design and the component set of `packages/ui`.
- The weights of the planner's objective function, tuned along the way and fixed in tests.

## Open items

- The thesis topic and supervisor, and whether the supervisor accepts the planner algorithm as the
  method for section 2.2.
- A public demo deployment.
- The access model for documents and channels.
