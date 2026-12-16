# Atrium: project design

Date: 2026-12-04 · Status: approved by the author on 2026-12-04, revised on 2026-12-09, 2026-12-11 and 2026-12-16

Marks: **[author]** is a decision the author made. **[proposed]** is Claude's call that the author
has not discussed and may change. A choice that has a record in `ai/decisions/` names it; the record
is the source of why.

## Intent

Atrium is one workspace for work and study: tasks, documents and a personal planner in one place
instead of Jira + Notion + a calendar. A team keeps its tasks and documents together, and each
member's planner lays their tasks out on a calendar automatically.

It serves two purposes at once **[author]**:

1. A bachelor's qualification work (NTU "Dnipro Polytechnic", specialty 122, defense in June 2027).
2. The main portfolio project for full-stack interviews, with the hardest and most visible parts on
   the frontend.

It is also an umbrella project **[author]**: instead of several pet projects that each repeat the
layout, auth and utilities, the shared base is written once and the modules (kanban with
drag-and-drop, an Obsidian-like markdown editor, planner) live on top of it. Each module should
cover about 80% of what a separate pet project would.

## Goals

- A product that can be shown after every phase.
- Phases 1–5 done by the end of May 2027, phase 6 (deployment and the public demo) by the defense.
- Two mathematical parts for section 2.2 of the thesis guidelines: the auto-scheduling algorithm
  (primary, hand-written) and the force-directed layout of the note graph (secondary).
- Real-time wherever it is natural: board, documents, presence, notifications.
- A clean monorepo with shared packages.

## Non-goals

- Offline mode and local-first storage **[author]**.
- A mobile app (responsive web only); a React Native app is a far idea (Ideas). No PWA
  **[author]**.
- Own WebRTC. Calls, if ever built, go through LiveKit (Ideas).
- External calendar sync (Google Calendar and the like): built only if someone asks for it
  **[author]**.
- AI features inside the product. The one exception is the backlog stage that exposes Atrium as an
  MCP server to AI clients; it needs its own decision record before it starts **[author]**.
- Billing, SSO and corporate identity providers. Sign-in through GitHub and Google is in the backlog
  **[author]**.
- Email sending: links are shown in the app instead (decision `no-email-links-instead`).
- A WYSIWYG editor in the Notion style: the editor is markdown-first **[author]**.
- The thesis paper and the presentation: prepared separately, outside this project **[author]**.
- Declined on 2026-12-16 **[author]**: two-factor sign-in; a Gantt or timeline view; recurring
  tasks; bulk actions in the task list; a public read-only link (the guest role covers it); Lighthouse
  CI and Web Vitals checks in CI (Atrium is not a public site); visual regression tests.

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
- All code is written from scratch **[author]**.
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
  collab    Hocuspocus server for collaborative documents (Yjs)            [planned, phase 5]
  backup    Nest app without HTTP: nightly pg_dump to S3 and its checks    [planned, backlog]
packages/
  shared    zod schemas, types and constants used by web and api
  ui        own components with CSS Modules, tokens and themes
  planner   the scheduling algorithm as a pure function, with its tests   [proposed, phase 4]
ai/         agent docs: map, workflow, rules, decisions, prompts, skills, plans and specs
```

What exists today is in `ai/map.md`. Conventions (process, commits, formatting, TypeScript, the API
and web layers) live in `AGENTS.md` and `ai/rules/`, not here.

### Stack

| Area                | Choice                                                                        | Mark                             |
| ------------------- | ----------------------------------------------------------------------------- | -------------------------------- |
| Monorepo            | pnpm workspaces, no task runner                                               | [author]                         |
| Backend location    | `apps/api` in the same repo, one language and runtime everywhere              | [author]                         |
| API                 | REST + OpenAPI                                                                | [author]                         |
| Validation          | zod schemas in `packages/shared`, used by forms and endpoints                 | [author]                         |
| Database            | PostgreSQL + Prisma 7                                                         | [author]                         |
| Frontend            | Vite, React 19, React Compiler                                                | [author]                         |
| Router              | TanStack Router, file-based routes with the Vite plugin                       | [author]                         |
| Server state        | TanStack Query; WebSocket events invalidate its cache                         | `events-invalidate-the-cache`    |
| UI state            | Zustand, small UI state only                                                  | [proposed]                       |
| Forms and i18n      | React Hook Form; i18next in Ukrainian (primary) and English                   | `react-hook-form-and-i18next`    |
| Styles              | own components + CSS Modules, no utility framework, no UI kit                 | [author]                         |
| Overlays            | native `<dialog>` and Popover API; Floating UI for positioning only           | [proposed]                       |
| Tests               | Vitest with TDD, fast-check properties; four or five Playwright scenarios     | [author]                         |
| Real-time transport | Socket.IO gateway in `api`, Redis adapter                                     | `socket-io-with-redis-adapter`   |
| Internal events     | `@nestjs/event-emitter`; history and audit stay in the transaction            | [author]                         |
| Queues              | BullMQ on Redis: scheduled jobs, notifications, planner recalculation         | [author]                         |
| Files               | S3-compatible storage (AWS S3 in production), presigned upload, server checks | [author]                         |
| Search              | PostgreSQL full-text search and `pg_trgm`, no separate search engine          | [author]                         |
| Observability       | Prometheus metrics, OpenTelemetry traces, Grafana; Sentry for errors          | [author]                         |
| Documents           | Yjs + Hocuspocus, state stored in Postgres, a markdown snapshot on save       | [proposed]                       |
| Drag-and-drop       | dnd-kit                                                                       | `dnd-kit-for-drag-and-drop`      |
| Markdown rendering  | react-markdown, no raw HTML; one renderer for every markdown text             | `react-markdown-single-renderer` |
| Note graph          | d3-force                                                                      | [proposed]                       |
| Runtime             | Node 24 or newer, pnpm pinned in `packageManager`                             | [author]                         |

The [author] rows of internal events, queues, files and search were chosen on 2026-12-09, and
observability on 2026-12-16; each gets its decision record in the first task of its stage.

## Security (guidelines section 1.5.2)

- Own JWT: access token in memory, refresh token in an httpOnly cookie, only its hash stored,
  rotation and reuse detection; argon2 password hashes (decision `own-jwt-auth`).
- Sign-in through GitHub and Google (backlog): authorization code with PKCE in our own code, a
  provider account is linked only by an email the provider has verified **[author]**.
- Workspace roles: owner, admin, member, guest; a guest sees only the projects they were added to.
- Another user's or another workspace's record answers `404`, never `403` **[author]**.
- Access is checked on every API request, on joining a WebSocket room and on opening a document in
  `collab`.
- Rate limiting on auth endpoints (decision `auth-rate-limits`), an append-only audit log of key
  actions (decision `audit-log-append-only-trigger`).
- Nightly `pg_dump` backups to S3 with a weekly restore check (backlog) **[author]**.
- No cookie banner: the only cookie is the refresh token, the rest is what the user chose
  (language, theme); a privacy page says so (backlog) **[author]**.
- The detailed access model for documents is deferred to phase 5 **[author]**.

## Phases

A phase closes only when it can be shown. Hour estimates are rough. In Linear a phase is a set of
numbered milestones, each holding small issues (decision `small-issues-one-branch`).

### Phase 1. Foundation (done)

- Monorepo, root tooling, `ai/` scaffolding, `AGENTS.md`, CI.
- The shared package, the API and web skeletons, the dev database.

### Phase 2. Account and workspaces (done)

- `packages/ui` base: tokens, themes (light and dark), the components.
- Registration, login, logout, refresh, the account page.
- Workspaces with roles, invite links, a server admin, an audit log.
- App shell: sidebar, header, workspace switcher, language and theme, keyboard shortcuts.

Details: `2026-12-04-account-and-workspaces-design.md`.

### Phase 3. Tasks (in progress, until early February)

- Projects inside a workspace, with guests.
- Statuses with categories; tasks with a markdown description, assignee, deadline, estimate,
  priority and subtasks.
- Kanban: a column per status, drag-and-drop of cards and columns, order by fractional ranks.
- Real-time board, presence; optimistic updates.
- Comments, labels and the task feed (comments and history together).
- A list view with filters, "My tasks".
- Sprints with story points, velocity and burndown; time tracking; task templates.

Details: `2026-12-07-tasks-design.md`.

### Phase 4. Personal planner (about 55 h, March to mid-April)

- A personal calendar with day and week views.
- Working hours and fixed events, created by hand in the app.
- Auto-scheduling: the user's tasks from all their workspaces (estimate, deadline, priority) are
  placed as blocks into free slots.
- Manual correction by dragging; a block moved by hand is pinned and survives rescheduling.
- A "reschedule" button and automatic recalculation when tasks change.
- A warning when a task does not fit before its deadline.
- The calendar belongs to the user and is private **[proposed]**; team availability (below) is the
  one exception.
- Team availability **[author]**: the owner and admins of a workspace see when its members are busy,
  in a Team view and next to the assignee picker; only the owner and admins see it **[author]**.
  Blocks of the workspace's tasks show their titles, everything else is plain "busy"; members are
  told in their planner who sees it, cannot hide it, and guests are not shown **[proposed]**
  (decision `chat-and-calls-are-ideas-availability-in-the-planner`).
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
5. Property-based tests with fast-check check the invariants of any result: no two blocks overlap,
   no block lies outside working hours, the blocks of a task add up to its remainder **[author]**.

### Phase 5. Documents (about 60 h, mid-April to May)

- A document tree in a workspace.
- CodeMirror 6 editor: markdown as text, live preview, code highlighting.
- Collaborative editing with cursors and presence.
- `[[Links]]` to documents with autocomplete; links to tasks.
- References by task key **[author]**: a task's key (`WEB-3`) in any markdown text links the task,
  with its status and a card on hover, and the editor suggests keys as they are typed; someone who
  cannot see the task gets plain text **[proposed]**. A bare key, not GitLab's `#` and `!`: in
  markdown `#` opens a heading and `!` an image **[proposed]**.
- A backlinks panel.
- A note graph: global for the workspace and local around the current note.

Each of phases 4 and 5 also brings its own help section, search results and saved items.

**Checkpoint: phases 1–5 are the minimum for the defense.**

### Phase 6. Deployment and public demo (from about 2027-05-20 to the defense in June)

The product goes up before the defense, so it can be shown by a link **[author]**.

- Docker images of the apps, hosting, a production setup: secrets, CORS, S3 files, HTTPS.
- A Content Security Policy for the web app **[author]**.
- Infrastructure as code **[author]**: the AWS side (the S3 bucket with public access blocked,
  encryption, CORS and lifecycle rules; the API's least-privilege IAM; a budget alert; CloudFront
  later) described in Terraform under `infra/`, with remote state, instead of the AWS console
  **[proposed]**.
- Demo seed data; Sentry and the observability stack (backlog) switched on in production.
- A public demo address.

## Backlog

Undated stages taken in between phases, each a Linear milestone numbered in the order it is taken
**[author]**.
A stage is planned and approved like any other before it starts.

- API infrastructure: request logs with a request id, security headers, rate limits behind a proxy,
  internal events instead of direct real-time calls, Playwright in CI.
- Queues and scheduled jobs on BullMQ, with a server-admin screen of background jobs.
- Task trash: soft delete, restore, undo, purge after 30 days.
- Backups: the `apps/backup` app, nightly dumps to S3 with 7 daily, 4 weekly and 6 monthly copies,
  a weekly restore check.
- Files: avatars, workspace and project icons, task attachments, images in markdown.
- An MCP server for AI clients with personal access tokens.
- Web resilience: an own error screen, a reload on a stale bundle, tab titles.
- Accessibility: a skip link and focus on navigation, lint and axe checks, forced colours, an
  accessibility settings panel (text size, contrast, underlined links, less motion), a screen-reader
  audit.
- Help and privacy: an in-app help section in Ukrainian and English, a privacy page.
- Notifications: in-app notifications delivered in real time, task watchers, mentions in comments,
  settings per type, reminders of a due date tomorrow and of an overdue task **[author]**.
- Saved items: starred tasks and projects, favourite projects in the sidebar.
- Sign-in through GitHub and Google, with sign-in methods in the account.
- Global search across tasks, projects and comments, with a `Ctrl+K` palette that also runs commands
  (create a task, go to a project, switch the theme) **[author]**.
- Project analytics **[author]**: a project dashboard (tasks by status and priority, overdue,
  throughput, cycle time, time tracked, velocity and burndown); the breakdown by person is seen only
  by the owner and admins **[proposed]**.
- Task links **[author]**: blocks and blocked by, related, duplicate, between tasks of one
  workspace; a blocked task is marked on the board and in the list.
- Account deletion **[author]**: a person deletes their own account with their password; their tasks,
  comments and history stay under "Deleted user"; an owner of a workspace with other members hands
  it over first. No data export **[author]**.
- Small improvements **[author]**: clickable checkboxes in a task description, drafts of comments
  and descriptions, first steps in a new workspace with a sample project.
- Tooling and CI **[author]**: dependency updates by a bot, a vulnerability audit and a bundle size
  budget in CI, a showcase page of `packages/ui` without Storybook.
- Code quality in CI **[author]**: a coverage threshold, CodeQL and secret scanning, the first
  property-based tests (fast-check) on the fractional ranks.
- Concurrent edits **[author]**: a task edit carries the version it saw; a stale one gets `409` and
  the web app offers the new version without losing the typed text.
- Web translations and preload **[author]**: the locale files split by feature with typed keys kept;
  routes and the task dialog preloaded on hover.
- Observability **[author]**: Prometheus metrics and OpenTelemetry traces of the API, Grafana with
  dashboards and alerts in a local Docker stack, errors of the API and the web app in Sentry.
- Load test **[author]**: demo data at scale, k6 scenarios run by hand or by a button in CI, slow
  queries found and indexed, a report with the numbers before and after.
- Server panel **[author]**: the server admin's area grows, a tab at a time, into one place that
  shows what happens on the server. A tab of ours goes through the API, so it is down when the API
  is.
  - Ours: users and the audit log (built), background jobs (backlog), backups, storage, status and
    an overview (accounts, workspaces, tasks, sign-ups per week).
  - Backups: each copy with its date, size, kind (daily, weekly, monthly), place and last check;
    back up now, download by a short-lived link, roll the whole database back to a copy
    **[author]**.
  - The rollback is run by `apps/backup` with the API in maintenance; the current database is kept
    for an undo, everything after the copy is lost, the audit entry is written after the swap. A
    broken API is restored from the command line instead.
  - Storage: bytes and files in S3 per workspace, files no record points to. Status: Postgres, Redis
    and the backup app alive, queue backlog, the version, the applied migrations.
  - Not ours: Grafana on its own subdomain for request, error, host and database metrics, a search
    over the logs of every app and alerts (a missed backup, a burst of errors); a tab links to it.
  - Not built: a shell in the browser.

## Ideas

Not planned and not dated: an idea becomes a phase or a backlog stage only when the author decides so
(decision `chat-and-calls-are-ideas-availability-in-the-planner`).

- Chat: channels per workspace and per project, direct messages, threads, mentions, unread counters;
  messages through the same markdown renderer; chat notifications on top of the notifications stage.
- Calls through LiveKit.
  - Meetings and time **[author]**, part of the calls idea: a Zoom room or a similar call tied to a
    task or a planner block and joined from there. At first a link to the meeting, recognised by its
    address like the tracker links; the Zoom API needs an OAuth app **[proposed]**. What "time"
    covers is still open.
- Integrations with other trackers, only if someone asks for them **[author]**: GitLab, GitHub,
  Linear and the like.
  - Links: a task keeps links to issues and merge requests elsewhere, each a badge with the
    provider's icon and a short name (`app!12`) that opens the item there **[author]**. The provider
    is told by the address, with no token; a live status (open, merged) needs an OAuth app per
    provider and webhooks **[proposed]**.
  - Import: moving a project's tasks over from another tracker **[author]**: one source at a time,
    from its export file, through a preview of how statuses, labels and people map, as a background
    job; no two-way sync **[proposed]**.
  - Items of a linked tracker may be referenced in markdown the same way as task keys (phase 5).
- Saved list filters as personal views **[author]**: how they fit inside a project is still open.
- "What changed since your last visit" in a workspace **[author]**.
- A mobile app on React Native **[author]**.

## Testing

- Vitest, test-first: the planner algorithm, the link parser, fractional ranks, utilities, services.
- Property-based tests (fast-check) where a pure function has invariants: ranks, the planner.
- A coverage threshold in CI; it rises with coverage and does not drop without a reason.
- API integration tests against Postgres in Docker.
- A k6 load test on demo data at scale, run by hand, not on every push.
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
- The access model for documents.
