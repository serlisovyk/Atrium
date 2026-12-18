# Atrium

🏛️ A workspace for work and study: tasks, documents and a personal planner in one place.

Atrium is a pnpm monorepo in strict TypeScript: a NestJS REST API on PostgreSQL, a Vite + React
single-page app, and a shared package of zod schemas that both sides validate against. The shared
base (layout, auth, utilities) is written once, and each module (kanban board, markdown editor,
planner) lives on top of it. Today the repo holds that base with accounts,
workspaces and audit logs; the modules are planned.

## ✨ Features

- REST API under `/api/v1` with a generated OpenAPI document and Swagger UI, and a Socket.IO gateway (`/api/socket.io`, Redis adapter) whose rooms of a user, a workspace and a project check access like the API; the web app keeps one connection per tab and refreshes what is open when someone else changes it, and shows a «no connection» mark in the header when it drops; the project header shows who else has the project open
- Environment validation on startup: an invalid env stops the API and names every bad variable
- One error envelope for every failure, with stable codes the web app can branch on
- Health check that queries the database and Redis and answers `503` when one is down
- Nightly background jobs on BullMQ (03:00 UTC): expired rows are cleaned up and forgotten time-tracking timers are stopped; the `notify` queue turns assignments, status changes, comments, mentions in comments, added guests and accepted invites into notifications, pushed to the open tab as `notification:created`
- Floor-plan logo, favicons, a web manifest and Open Graph tags; `public/` holds the icons and `robots.txt`
- Web app shell with a sidebar that folds to icons (button or `Ctrl+B`, remembered) and a header, in Ukrainian and English, with a light, a dark and a system theme
- Keyboard shortcuts: `G` then `O`, `M`, `P`, `U`, `S` or `L` opens a workspace section (settings and log for managers), `Ctrl+K` opens the search and the commands, `?` on any layout lists the keys of your role
- Keyboard and screen reader: the first Tab on any page shows a «Перейти до змісту» link that jumps past the menus to the content, and after a move to another page the focus lands on its heading, so a screen reader reads where you are
- Every screen sits in one centered content column; the workspace overview shows the first five members with their total, the five latest log events and the number of active invites (owner and admin), and a «Перші кроки» card with three steps ticked by the data (a project, a task, an invite) and a sample-project button for owners and admins, which a person can hide
- One zod schema per contract, shared by the API and the web app
- Open registration and login by email and password (argon2); 15-minute access tokens behind a global auth guard, per-address rate limits kept in Redis
- Device sessions on a rotating refresh token in an `httpOnly` cookie, with reuse detection, logout, a password change and log out everywhere; a server admin (`ADMIN_EMAIL`) lists accounts, bans them, makes password reset links (none for the admin's own account: a console script makes that one) and reads an audit log of account events and the state of the background jobs (the next run, the last result and error of each, a run on demand); the admin pages `/admin/users` (accounts, bans, reset links), `/admin/audit` (the audit log) and `/admin/jobs` (each job's schedule, next and last run and failure, and a run-now button) do it in the web app
- Login, registration and password reset screens that show server and validation errors at their fields, in both languages; the reset page `/reset/<token>` takes a link made by the server admin
- Workspaces in the web app: the shell under `/workspaces/<slug>` (the old `/w/<slug>` paths redirect), a create screen and dialog, a header switcher, roles, members and a settings page (name, address, ownership transfer, deleting); owners and admins hand out invite links, and a person joins through `/invite/<token>`, signed in or after signing in
- Audit logs in the web app, 20 events to a page, newest first: the workspace log `/workspaces/<slug>/log` for owners and admins, with a page number past the end moved to the last page, a search and filters (event type by group, author, period) kept in the address
- Projects in the API: an owner or admin creates one with a unique key (`WEB`) or a ready sample (`POST .../projects/sample`), renames, archives (read-only) and restores it, the owner deletes it; members list and open them, a guest sees only the projects they were added to; each has statuses with categories (the default set in the author's language or a copy of another project's), which an owner or admin adds, edits, reorders and deletes; in the web app the sidebar lists the active projects (the starred ones first, in «Обране»), `/workspaces/<slug>/projects` lists them with an Archive and lets an owner or admin create one (the key follows the name; a new project gets the default statuses in the language of its author (Ukrainian or English) and no labels, or a copy of another project's statuses and labels, an archived one too), and `/workspaces/<slug>/projects/<KEY>` opens one, with a gear to its settings page (`.../settings`, owner and admin; a member sees only the labels), a menu of sections with a card each (a select on a phone): rename, manage the statuses (add, edit, reorder with up and down buttons, delete moving the tasks) and the labels (add, rename, recolour, delete; they show on the board cards and are chosen, or made from a search, in the task dialog), add or remove guests, archive and restore, and delete by typing the key (owner)
- Tasks in the API: a numbered task (`WEB-12`) in a project with one assignee, due date, estimate and priority, plus one level of subtasks and markdown comments; deleting a task moves it, with its subtasks, to the trash of the project, from where it is restored to the same place (the owner and admin, a member for their own tasks) or deleted for good (owner and admin), and a nightly job deletes it for good after 30 days; in the web app deleting a task asks nothing and offers «Скасувати» in a toast for a few seconds, the trash page of the project (the bin icon beside the settings) lists the deleted tasks, each with the days left, to restore or delete for good, and a project page is a kanban board with a column per status and cards (key, title, assignee, priority, deadline, subtasks), a task opens in a two-column dialog at its own address (each property saves as soon as it is changed; the `- [ ]` steps of its markdown description are checkboxes that whoever may edit the task ticks with a click or Space, and markdown tables and strikethrough render everywhere) with its history and comments as one feed (write, edit and delete a comment; another tab's changes appear by themselves; an unsent comment or description edit survives closing the dialog or a reload as a draft kept in the browser), and a member, admin or owner creates one in a dialog (button, `C` or the plus of a column) with a title, status, assignee, priority, due date and an estimate like `1h 30m`; cards move between columns and inside one by mouse, touch or keyboard, and an owner or admin reorders the columns by their title; the same tasks open as a table (cards on a phone) from the «Список» switch of the project page: sort by a column, page through them, and filter by status, assignee, label, priority and deadline (a «Фільтри» popover, the active ones as chips over the table) or search by title or key, all kept in the address so a link opens the same list; «Мої задачі» (`/workspaces/<slug>/my-tasks`, `G` then `M`) gathers your tasks from every project you can see by status category, as a list or a board you drag between columns to change the status, and another tab's changes appear by themselves
- Story points and sprints in the API: a task has points from the Fibonacci scale (1, 2, 3, 5, 8, 13) and a project can switch sprints on in its settings; a sprint is planned, started (one active at a time, its points fixed) and completed, and the open tasks move to the next sprint or the backlog; the task list and the board filter by sprint, and velocity and burndown are read from the task history; in the web app a project owner or admin switches sprints on in the settings, a task shows its points (top-level tasks only) on the board card, in the list and in the dialog, and the «Беклог» view of the project (shown only with sprints on) lists the backlog and the open sprints as blocks with their point sums, where a member creates, changes, starts and deletes a planned sprint, completes the active one (moving its open tasks to the backlog or a planned sprint) and moves a task between the blocks from a «Перенести в…» menu on its row (with a sprint active the board shows only its tasks, with a «Спринт n» / «Весь проєкт» switch and a header with the goal, the points done and the complete button; the sprint column and filter are in the task list, the sprint is in the task dialog and its history), and the backlog ends with a velocity bar chart of the completed sprints (points at the start and completed, with the average of the last three) whose sprints each open a burndown line chart, which the sprint board also shows for the active sprint in a collapsible block that remembers its state per project
- Project analytics in the API: one call gives the task counts by status category and priority, the overdue count, the tasks completed per week, the cycle time (average and median), the time spent and, with sprints on, the velocity and the burndown of the active sprint; the owner and the admin also get the workload by person; the web app shows them on an «Аналітика» page of the project (an icon in its header): cards, the tasks by status and priority, the throughput by week, with sprints on the velocity and the burndown of the active sprint, and for an owner and an admin the workload table, over 4, 8 or 26 weeks kept in the address
- Search in the API: one call finds the tasks, the projects and the comments of a workspace by the beginning of a word in a title, a description or a comment, by a typo in a title and by a task key (`WEB-12` first), in Ukrainian and English; archived projects come last and a guest finds only their own projects; in the web app `Ctrl+K` (`⌘K` on a Mac) or the header button opens a palette over it: the groups «Задачі», «Проєкти» and «Коментарі» with the found words marked, arrow keys and `Enter` (a comment opens its task with the comment scrolled into view and highlighted), and, while the field is empty, the tasks opened last (kept in the browser, removed on sign-out) and the commands run most often; the same palette runs commands (create a task, go to a project or a workspace, my tasks, workspace settings for owners and admins, account, change the theme or the language, log out) that are found by their name, listed beside the results, alone after a `>`, and sometimes ask for a project or a workspace in a second step
- Links between tasks: a task blocks, relates to or duplicates another task of the workspace (`blocks` cannot close a circle of any length, a repeat from either side is a conflict); a task shows its links in groups, a board or list card says `isBlocked` while an unclosed task blocks it, the history of both tasks records the change, and both refresh live; a guest links only a task assigned to them inside their project; in the web app the task dialog has a «Зв’язки» section (a type and a task picked from the project or typed as a key, errors at the field) and a blocked task carries a «Заблоковано» mark on the board and in the list
- Task templates in the API: a project keeps templates (name, title prefix, markdown description, labels, priority, estimate, points) that an owner or admin manages, and a member, admin or owner makes a task from one in a single request: the prefix goes before the title and the fields of the request win over the template's; in the web app an owner or admin manages the templates in the «Шаблони» section of the project settings, and the «Нова задача» dialog gets a «Шаблон» field (and the plus of a board column a «З шаблону…» item) that fills the form from a template
- Time entries in the API: a person logs minutes on a task for a day (the client's own calendar day), changes or deletes only their own entries, and a task shows the minutes spent on it and on it with its subtasks next to the estimate; a guest logs time only on a task assigned to them; a timer (one per person, across workspaces) logs the minutes as an entry when it stops; a time report of a sprint, or of a project for a period, gives the estimate against the time per task and the time per person
- Time in the web app: the task dialog has a «Час» section with the time spent against the estimate, the entries and a form for a free-form duration («1h 30m», «1.5h»); another tab's entries appear live; the «Час» view of a project reports a sprint, or any period set by two date fields in the address, as time and the number of tasks per person (an owner and an admin see everyone, a member only themselves, all with the team total) and per task against the estimate, an overrun marked by sign and icon, not only colour; a timer starts and stops there, runs as a chip in the header on every page (and as a clock on the board card of its task) and, stopped, logs the minutes and says so in a toast with a link to the task; another tab shows and drops the chip by itself
- Notifications in the web app: a bell in the header counts the unread ones and opens a popover with the list, newest first, 20 to a page (a «Показати ще» button loads more); a row says who did what to which task, project or workspace and when, an unread one is marked, a click opens the object and marks it read, «Позначити все прочитаним» clears the counter, and a live event refreshes both without a reload
- Saved items in the web app: a star in the header of the task dialog and of the project page, or on a project row of the sidebar, saves it (at once, undone with a toast if the server refuses), and «Збережене» in the account sidebar (`/saved`) lists everything saved across workspaces, tasks and projects in two groups, each row linking to its object with a button to remove it
- Watching in the web app: the task dialog has a «Стежити» button with the number of watchers (at once, undone with a toast if the server refuses), also in an archived project and for a guest of the project
- A privacy page at `/privacy`, open without signing in: what the server stores, the one cookie, the browser storage keys, who sees what, in Ukrainian and English; linked from the login and registration cards, the account page and the help
- A help section at `/help`, open without signing in: a sidebar of sections with a search over their titles and subheadings, texts in Ukrainian and English, and a «Довідка» button in the header and a link on the login page
- An account section with its own sidebar: the name and an avatar, the language, the theme and the accessibility settings (kept on the account, they follow it to every device), the password, log out and the shortcuts; a server admin sees the admin pages there too
- _Planned:_ tasks on a real-time kanban board in the projects, a personal planner that schedules tasks on a
  calendar, collaborative markdown documents with backlinks and a note graph, a public demo

## 🧰 Tech Stack

- Node.js 24
- pnpm workspaces
- TypeScript
- NestJS 11
- PostgreSQL 16
- Redis 7
- Socket.IO, ioredis, BullMQ
- nestjs-pino
- Prisma 7
- zod, nestjs-zod
- Swagger / OpenAPI
- React 19 with the React Compiler
- Vite
- TanStack Query, TanStack Router
- Zustand, i18next
- CSS Modules, own component library
- Vitest, Testing Library, Supertest, Playwright
- ESLint, Stylelint, Prettier, Husky, lint-staged
- Docker Compose
- GitHub Actions

## 📁 Project Structure

```text
apps/
  api/                  NestJS REST API
    src/
      common/
        config/         ConfigModule, the flat env schema, validateEnv, getEnv
        errors/         Global exception filter, error envelope
        events/         EventsModule: the bus of the internal events (@nestjs/event-emitter)
        logger/         LoggerModule (nestjs-pino): the request line, redaction
        jwt/            JwtModule: the access token secret, lifetime and algorithm
        throttler/      ThrottlerModule on Redis counters, the RateLimit decorator of a route
        failure-limiter/ FailureLimiter: the Redis counter of failed logins per email
        prisma/         PrismaService, PrismaModule, generated client
        redis/          RedisService (ioredis) and its module
        queue/          QueueModule: BullMQ on its own Redis connection and key prefix
      shared/
        constants/      API prefix and name, env defaults, Swagger paths
        setup/          setupApp (prefix, filter, pipes), setupSwagger
        utils/          Random tokens and their SHA-256 hash
      modules/
        identity/       Users, sessions, auth, account, password reset, server admin
        workspaces/     Workspaces, members, invite links
        tracker/        Projects (guests), statuses, labels, sprints, task templates, tasks (board, comments, feed, history, time entries, timer, watchers), project analytics, search
        audit/          AuditService: events written in the action's transaction, and their reads
        notifications/  The personal notifications of a person: made from task and access events by the `notify` queue, the list, the counter, reading; the clean-up when access is lost
        saved/          The tasks and projects a person saved: save, remove, the list; the clean-up when access is lost
        realtime/       Socket.IO gateway, rooms, the Redis adapter, RealtimeService, listeners of the bus events
        maintenance/    The `maintenance` queue: its worker, the nightly schedule, the cleanup and the timer stop
        system/         Welcome and health endpoints
      scripts/          Console scripts: the admin's reset link, the demo seed, the maintenance run
      main.ts           Bootstrap entry point
    prisma/             Prisma schema, models (one file each) and migrations
    tests/              API tests: e2e over the app, integration on the database, unit
  web/                  Vite + React SPA
    e2e/                Playwright config and browser scenarios
    src/
      app/              App, providers, router, file-based routes
        layout/         App shell: header, sidebar
      pages/            Overview, members, settings, workspace log, create-workspace, not-found, login, registration, password reset, invite, invalid-link, account, account security, account shortcuts, admin users, admin audit and admin jobs pages
      features/
        account/        Profile form and the account service
        admin/          The server admin's users and background jobs pages: search, paging, ban, unban, reset link, job state and run
        audit/          The workspace log and the account log: list, event text, paging
        auth/           Session: service, queries, provider
        invites/        Invite dialog with a copyable link, the list of active invites and revoke
        members/        Member list, role menu, removal and leaving, with their confirmation
        password-reset/ Reset by link: the check, the form, the states of the screen
        preferences/    Theme, language and accessibility: stores, menus, dialog, saved on the account
        shortcuts/      Shortcut registry, the key handler, the shortcuts dialog and list
        workspaces/     Workspaces: service, create and settings forms, header switcher
      shared/
        api/            axios instance, BaseService, token refresh
        components/     Pager, ButtonLink, Logo, the no-connection mark
        config/         ROUTES, API_ROUTES, API_QUERY_KEYS
        constants/      App name, modules, icon constants
        forms/          Form: a zod schema and a field array
        hooks/          Shared hooks: copy text, redirect to the last page
        i18n/           i18next setup, the uk and en locales
        realtime/       The socket, room hooks, event hooks, the connection flag
        session/        The access token store
        toast/          One toast message store, shown in the base layout
        testing/        Test helpers
        utils/          LocalStorage, date formatting
packages/
  ui/                   Own components, design tokens and both themes (CSS Modules)
  shared/               zod schemas, their types and constants: the API contract
ai/                     Agent docs: repo maps, rules, decisions, workflow, plans
docker-compose.dev.yml  Dev PostgreSQL and Redis
```

## ⚙️ Environment Variables

The API reads `apps/api/.env` when it exists. `apps/api/.env.sample` lists every key with a
description as its value; create the file with real values:

```bash
DATABASE_URL=postgresql://atrium:atrium@localhost:5432/atrium
REDIS_URL=redis://localhost:6379
WEB_URL=http://localhost:5173
JWT_ACCESS_SECRET=<at least 32 random characters>
```

Those URLs point at the database and the Redis of `pnpm db:up`; `WEB_URL` is the address of the web app (the `admin:reset-link` script builds its link from it); `JWT_ACCESS_SECRET` signs the access tokens. `NODE_ENV` (default `development`), `PORT`
(default `3000`), `LOG_LEVEL` (`fatal` to `trace` or `silent`; default `debug`, `info` in production, `error` in test) and `TRUST_PROXY` (the number of reverse proxies in front of the API, so the client address comes from `X-Forwarded-For`; default `0`; set it only behind a real proxy, otherwise a client can forge its address), `ADMIN_EMAIL` (the email of the server admin; empty or unset means there is none) and `DEMO_PASSWORD` (the password of the demo accounts, default `demo-pass-123`, for the demo only) are optional. The env is validated at startup: a missing or malformed value stops
the API at once and names every offending key, never its value.

The web app reads `apps/web/.env` when it exists: `API_URL` is the API its dev server proxies `/api` to, for
example `http://localhost:3000`. It has no default: without it nothing is proxied. `apps/web/.env.sample`
describes it.

## 🐳 Docker

Docker runs only the dev services: PostgreSQL 16 on port `5432`, with the user, the password and the
database all `atrium`, and Redis 7 on port `6379`, each with its data in a named volume.

```bash
pnpm db:up
pnpm db:down
```

A fresh database needs the Prisma migrations before the API can store anything:

```bash
pnpm --filter @atrium/api exec prisma migrate deploy
```

The Prisma CLI reads `DATABASE_URL` from `apps/api/.env` when the file exists; a `DATABASE_URL` set in
the shell wins over it.

After a change to a model in `prisma/models/`, `prisma migrate dev` creates a migration and
`pnpm --filter @atrium/api exec prisma generate` refreshes the client.

## 🌐 Production

The web app and the API share **one origin**: a reverse proxy serves both on one domain, so the API needs no CORS
(`enableCors` is never called). Build the web app (`pnpm --filter @atrium/web build`), serve it as static files and
route by path, for example with nginx:

```nginx
location /api/ {
  proxy_pass http://127.0.0.1:3000;   # REST, /api/docs and Socket.IO (/api/socket.io)
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection $connection_upgrade;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
location / { root /srv/atrium/web; try_files $uri /index.html; }
```

Set `NODE_ENV=production` (the refresh cookie becomes `Secure`, so the domain must be served over https) and
`TRUST_PROXY=1` for one proxy, so the rate limits see the client address from `X-Forwarded-For`. `$connection_upgrade` is
the usual nginx `map` of `$http_upgrade`.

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

The apps run and test against the built `@atrium/shared` and `@atrium/ui`, so build once after a
fresh clone and after a change to either package.

Run in development mode:

```bash
pnpm dev
```

The API runs on `http://localhost:3000` in watch mode, the web app on `http://localhost:5173` and
proxies `/api` to the API. `http://localhost:5173/dev/ui` shows every `@atrium/ui` component in its states, in both
themes and languages; it exists in the dev server only. The route tree of the web app is generated by the router plugin into
`apps/web/src/app/route-tree.gen.ts`, which is committed.

Run the built API:

```bash
pnpm --filter @atrium/api start
```

Make a reset link for the server admin from the console, for an admin who cannot sign in (the admin's link
is refused by the API on purpose). It needs the built API, a reachable database, `ADMIN_EMAIL` and `WEB_URL`; it prints
`<WEB_URL>/reset/<token>`:

```bash
pnpm --filter @atrium/api admin:reset-link
```

Run the nightly maintenance at once, without the queue (for development and the demo). It needs the built API and a
reachable database; it prints what it deleted, purged and stopped, see «Background Jobs»:

```bash
pnpm --filter @atrium/api maintenance:run
```

Fill an empty database with demo data: the studio «Зерно» with its people, roles, invites, bans, journals and a tracker with
seven weeks of history (projects, sprints, tasks, comments, time). It needs the built API and a migrated database; it
refuses to run with `NODE_ENV=production`. Everything it creates is marked as test data (emails `@demo.test`, workspace slugs `demo-…`); run again, it changes nothing, and `--reset` deletes the demo data
and creates it again, leaving everything else:

```bash
pnpm demo:seed
pnpm demo:seed --reset
```

All demo people share `DEMO_PASSWORD`. Set `ADMIN_EMAIL=admin@demo.test` before the first run to get the admin and the
bans and reset links in its log; any other `ADMIN_EMAIL` skips them. The command prints the logins at the end:

| Email                 | Role                                                 | Look at                               |
| --------------------- | ---------------------------------------------------- | ------------------------------------- |
| `admin@demo.test`     | server admin                                         | users, bans, reset links, account log |
| `olena@demo.test`     | owner of Зерно, member of Дипломна робота            | journal, boards, sprints, a timer     |
| `taras@demo.test`     | admin of both, the founder who handed ownership over | the transfer in the journal           |
| `nadiia@demo.test`    | guest of Зерно and of the project WEB                | the view of a guest                   |
| `emma@demo.test`      | member of Зерно                                      | the English interface                 |
| `viktoriia@demo.test` | no workspace                                         | the first login                       |
| `boris@demo.test`     | banned                                               | cannot log in                         |

The projects, all in «Студія «Зерно» (Демо)» but `LIT`:

| Project | Look at                                                                    |
| ------- | -------------------------------------------------------------------------- |
| `WEB`   | a kanban of 60+ tasks: labels, subtasks, links, a guest; the filtered list |
| `APP`   | the backlog, velocity of three sprints, burndown, the time report          |
| `THS`   | its own statuses                                                           |
| `PROMO` | an archived project; `OLD` was deleted and is only in the journal          |
| `LIT`   | a project of «Дипломна робота (Демо)», for the workspace switcher          |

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

Size of the built web bundle against its budget (gzip: the entry JS chunk, all JS and all CSS, limits
in `.size-limit.json`); it reads `apps/web/dist`, so run `pnpm build` first. CI runs it after the build:

```bash
pnpm size
```

Known vulnerabilities in the production dependencies (`pnpm audit`, `high` and `critical` fail); it needs the network:

```bash
pnpm audit:deps
```

Coverage of the same tests, one package after another: a summary in the terminal and an HTML report in
each package's `coverage/`:

```bash
pnpm test:coverage
```

Integration tests on the database of `DATABASE_URL` (and the Redis of `REDIS_URL`, default `redis://localhost:6379`):

```bash
DATABASE_URL=postgresql://atrium:atrium@localhost:5432/atrium pnpm --filter @atrium/api test:integration
```

The tests do not read `apps/api/.env`: the variables come from the shell.

Browser tests (Playwright: login, inviting and joining by a link, a card moved on the board seen in a second browser), outside `pnpm test`:

```bash
pnpm --filter @atrium/web exec playwright install chromium   # once
docker run -d --rm --name atrium-pg-e2e -e POSTGRES_USER=atrium -e POSTGRES_PASSWORD=atrium -e POSTGRES_DB=atrium -p 54320:5432 postgres:16-alpine
docker run -d --rm --name atrium-redis-e2e -p 63790:6379 redis:7-alpine
pnpm build
DATABASE_URL=postgresql://atrium:atrium@localhost:54320/atrium REDIS_URL=redis://localhost:63790 JWT_ACCESS_SECRET=<32+ characters> pnpm test:e2e
docker stop atrium-pg-e2e atrium-redis-e2e
```

The run migrates that database, starts the built API and the web dev server on ports of its own
(`E2E_API_PORT` default `3100`, `E2E_WEB_PORT` default `5100`), registers its users with unique emails and
runs the browser in Ukrainian, the default language of an account; it never reuses a running
server. Use a throwaway database: nothing is cleaned up. `playwright-report/` and `test-results/` in
`apps/web` are git-ignored.

## 🔄 CI

GitHub Actions runs four parallel jobs on every push: `check` (lint, Stylelint, the format check, the build, the
bundle size, the typecheck and the tests), `integration` (the API integration tests against PostgreSQL 16 and Redis 7
services), `e2e` (the Playwright scenarios in Chromium on the same services; the report and the traces of a failure
are kept as an artifact for 7 days) and `audit` (`pnpm audit:deps`: no `high` or `critical` advisory in the production
dependencies; no services, no build). The pre-commit hook runs ESLint, Stylelint and Prettier on the staged files via
Husky and lint-staged.

Dependabot opens a weekly pull request per group of minor and patch updates of the npm packages and the GitHub
Actions, and one per major update (`.github/dependabot.yml`); it does not merge anything. Dependabot alerts and
security updates are switched on by hand in the repository settings.

## 🔌 API Endpoints

All routes are served under the global prefix `/api/v1`. Swagger UI is at `/docs`, the OpenAPI
document at `/openapi.json`.

### Auth

```text
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/refresh
POST /api/v1/auth/logout
GET  /api/v1/auth/me
```

`POST /api/v1/auth/register` takes `{ "email", "name", "password" }` (the email is trimmed and
lowercased, the name trimmed to 1 to 100 characters, the password 8 to 128) and answers `201` with
`{ "accessToken", "user": { "id", "email", "name" } }` and the refresh cookie. A taken email, in any letter case, is `409` `CONFLICT`; an
invalid body is `400` `VALIDATION_FAILED`. Both carry `details` mapping each field to a code.

`POST /api/v1/auth/login` takes `{ "email", "password" }` and answers `200` with
`{ "accessToken", "user" }`. An unknown email, a banned account and a wrong password give the same `401`
`INVALID_CREDENTIALS`. The access token lives 15 minutes; send it as `Authorization: Bearer <token>`.
Registration and login also set the `atrium_refresh` cookie (`httpOnly`, `SameSite=Strict`, path
`/api/v1/auth`, 30 days, `Secure` in production). `POST /api/v1/auth/refresh` takes no body: it rotates
the cookie and answers `200` with a new `{ "accessToken", "user" }` and a new cookie. A rotated token
replayed within 10 seconds gets another successor; replayed later it closes every session of the user.
Any failure is `401` `UNAUTHORIZED` and clears the cookie. `POST /api/v1/auth/logout` deletes the
session and clears the cookie, and answers `204` even without a cookie.

Registration (3 per hour), login (5 per 15 minutes) and refresh (20 per minute) are limited per client
address: over the limit the answer is `429` `TOO_MANY_REQUESTS` with `Retry-After` in seconds. A login is also
limited per email: 10 failed attempts an hour, from any address, for an unknown email too; a successful login is not
counted, and a password reset clears the count. The
counters live in the memory of the API process; the invite preview (30 per minute) and join (10 per minute) are limited the same way; the other routes are unlimited.

`GET /api/v1/auth/me` answers `200` with `{ "user", "isServerAdmin" }` (`true` only for the account of `ADMIN_EMAIL`) and `401` `UNAUTHORIZED` for a missing, malformed
or expired token or a deleted user. Every route needs a token unless it is public: the system
endpoints, registration, login, refresh, logout and the invite preview are.

### Account

```text
GET   /api/v1/account
PATCH /api/v1/account
POST  /api/v1/account/password
POST  /api/v1/account/logout-all
```

`GET /api/v1/account` answers `200` with `{ "user" }`: `id`, `email`, `name`, `language` (`uk` or `en`, default `uk`) and
`theme` (`system`, `light` or `dark`, default `system`), `textSize` (`standard`, `large` or `xlarge`: 100, 112 or 125%, default `standard`),
`highContrast`, `underlineLinks` and `reduceMotion` (booleans, default `false`), the same user as registration, login and `me` answer.
`PATCH /api/v1/account` takes any of those fields and `name` (trimmed to 1 to 100 characters) and
answers `200` with the stored `{ "user" }`; a field out of its rule or a body with none of them is `400`
`VALIDATION_FAILED`. Both change only the account of the access token.

`POST /api/v1/account/password` takes `{ "currentPassword", "newPassword" }` (8 to 128 characters each) and answers
`204`: the other sessions of the user are closed and the session of the access token stays. A wrong current password is
`400` `VALIDATION_FAILED` with `details` `{ "currentPassword": "WRONG_PASSWORD" }`; the route is limited to 5 requests per
15 minutes per address (`429`). `POST /api/v1/account/logout-all` deletes every session of the user, the current one
included, clears the cookie and answers `204`. Both need an access token, which names its session in the `sid` claim.

### Notifications

```text
GET  /api/v1/notifications
GET  /api/v1/notifications/unread-count
POST /api/v1/notifications/:id/read
POST /api/v1/notifications/read-all
```

The notifications of the access token's user only. `GET /api/v1/notifications` answers `200` with `{ "items", "nextCursor" }`, the newest first, 20 to a page; `cursor` is the `nextCursor` of the previous page, `unread=true` lists only the unread ones, anything else in either is `400`. An item is `{ "id", "type", "createdAt", "readAt", "actor", "workspace", "project", "task", "data" }`; the names are read when the list is read, and an object is `null` when the notification has none, the actor's account is gone or the task is in the trash. `unread-count` answers `{ "count" }`. `POST .../:id/read` and `POST .../read-all` answer `204`; another person's or a missing id is `404` `NOT_FOUND`. A notification is deleted when its recipient is removed from the workspace (or leaves it) or taken off the project as a guest, or made a guest of the workspace (the notifications of its projects go), so a list never holds one they cannot open. Notifications are made a moment after the event by a job of the `notify` queue: `task_assigned`, `task_status_changed`, `task_commented`, `comment_mention`, `project_guest_added`, `invite_accepted`. `task_status_changed` and `task_commented` go to the watchers of the task, except those the comment mentions: they get `comment_mention` instead. The author of the action gets none, and nobody who cannot open the project; an unread notification of the same type about the same task is updated (`data.count`) instead of a new row. Each new or updated one is announced to the person's open tabs by the socket event `notification:created` with `{ id, type }`.

### Saved

```text
GET    /api/v1/saved
PUT    /api/v1/saved/tasks/:taskId
DELETE /api/v1/saved/tasks/:taskId
PUT    /api/v1/saved/projects/:projectId
DELETE /api/v1/saved/projects/:projectId
```

The saved tasks and projects of the access token's user only. `GET /api/v1/saved` answers `200` with `{ "items" }`: the whole list, the newest first, no cursor; `kind=task` or `kind=project` narrows it, anything else is `400`. An item is `{ "id", "kind", "createdAt", "workspace" }` and either `task` (`id`, `number`, `key`, `title`, `project`) or `project` (`id`, `key`, `name`); the names are read when the list is read, and a task in the trash is not listed until it is restored. `PUT` saves and answers `204`, as does saving again; `DELETE` answers `204` whether the object was saved or not. A task or a project that does not exist or that the caller cannot open is `404` `NOT_FOUND` on `PUT`, an id that is not a uuid `400`. A saved item is deleted when its person is removed from the workspace (or leaves it), taken off the project as a guest or made a guest of the workspace, and with its task, project or workspace. Every answer that returns a task or a project (read, create, change, move, archive, restore) carries `isSaved` on it.

### Workspaces

```text
POST /api/v1/workspaces
GET  /api/v1/workspaces
GET  /api/v1/workspaces/:slug
PATCH /api/v1/workspaces/:slug
DELETE /api/v1/workspaces/:slug
POST /api/v1/workspaces/:slug/transfer
GET  /api/v1/workspaces/:slug/members
PATCH /api/v1/workspaces/:slug/members/:userId
DELETE /api/v1/workspaces/:slug/members/:userId
DELETE /api/v1/workspaces/:slug/members/me
GET  /api/v1/workspaces/:slug/projects/:key/members
POST /api/v1/workspaces/:slug/invites
GET  /api/v1/workspaces/:slug/invites
DELETE /api/v1/workspaces/:slug/invites/:id
GET  /api/v1/workspaces/:slug/audit
POST /api/v1/workspaces/:slug/projects
GET  /api/v1/workspaces/:slug/projects
GET  /api/v1/workspaces/:slug/projects/:key
GET  /api/v1/workspaces/:slug/projects/:key/guests
POST /api/v1/workspaces/:slug/projects/:key/guests
DELETE /api/v1/workspaces/:slug/projects/:key/guests/:userId
PATCH /api/v1/workspaces/:slug/projects/:key
POST /api/v1/workspaces/:slug/projects/:key/archive
POST /api/v1/workspaces/:slug/projects/:key/restore
DELETE /api/v1/workspaces/:slug/projects/:key
GET  /api/v1/workspaces/:slug/projects/:key/statuses
POST /api/v1/workspaces/:slug/projects/:key/statuses
PATCH /api/v1/workspaces/:slug/projects/:key/statuses/:id
PATCH /api/v1/workspaces/:slug/projects/:key/statuses/:id/position
DELETE /api/v1/workspaces/:slug/projects/:key/statuses/:id
GET  /api/v1/workspaces/:slug/projects/:key/labels
POST /api/v1/workspaces/:slug/projects/:key/labels
PATCH /api/v1/workspaces/:slug/projects/:key/labels/:id
DELETE /api/v1/workspaces/:slug/projects/:key/labels/:id
GET  /api/v1/workspaces/:slug/projects/:key/task-templates
POST /api/v1/workspaces/:slug/projects/:key/task-templates
PATCH /api/v1/workspaces/:slug/projects/:key/task-templates/:id
DELETE /api/v1/workspaces/:slug/projects/:key/task-templates/:id
POST /api/v1/workspaces/:slug/projects/:key/task-templates/:id/tasks
GET  /api/v1/workspaces/:slug/projects/:key/sprints
POST /api/v1/workspaces/:slug/projects/:key/sprints
PATCH /api/v1/workspaces/:slug/projects/:key/sprints/:id
DELETE /api/v1/workspaces/:slug/projects/:key/sprints/:id
POST /api/v1/workspaces/:slug/projects/:key/sprints/:id/start
POST /api/v1/workspaces/:slug/projects/:key/sprints/:id/complete
GET  /api/v1/workspaces/:slug/projects/:key/sprints/velocity
GET  /api/v1/workspaces/:slug/projects/:key/sprints/:id/burndown
GET  /api/v1/workspaces/:slug/projects/:key/analytics
GET  /api/v1/workspaces/:slug/projects/:key/analytics/workload
GET  /api/v1/workspaces/:slug/projects/:key/sprints/:id/time-report
GET  /api/v1/workspaces/:slug/projects/:key/time-report
GET  /api/v1/workspaces/:slug/projects/:key/tasks
POST /api/v1/workspaces/:slug/projects/:key/tasks
GET  /api/v1/workspaces/:slug/projects/:key/tasks/:number
PATCH /api/v1/workspaces/:slug/projects/:key/tasks/:number
POST /api/v1/workspaces/:slug/projects/:key/tasks/:number/move
DELETE /api/v1/workspaces/:slug/projects/:key/tasks/:number
POST /api/v1/workspaces/:slug/projects/:key/tasks/:number/restore
PUT  /api/v1/workspaces/:slug/projects/:key/tasks/:number/watch
DELETE /api/v1/workspaces/:slug/projects/:key/tasks/:number/watch
GET  /api/v1/workspaces/:slug/projects/:key/trash
DELETE /api/v1/workspaces/:slug/projects/:key/trash/:number
DELETE /api/v1/workspaces/:slug/projects/:key/trash
GET  /api/v1/workspaces/:slug/projects/:key/tasks/:number/comments
POST /api/v1/workspaces/:slug/projects/:key/tasks/:number/comments
PATCH /api/v1/workspaces/:slug/projects/:key/tasks/:number/comments/:commentId
DELETE /api/v1/workspaces/:slug/projects/:key/tasks/:number/comments/:commentId
GET  /api/v1/workspaces/:slug/projects/:key/tasks/:number/time-entries
POST /api/v1/workspaces/:slug/projects/:key/tasks/:number/time-entries
PATCH /api/v1/workspaces/:slug/projects/:key/tasks/:number/time-entries/:entryId
DELETE /api/v1/workspaces/:slug/projects/:key/tasks/:number/time-entries/:entryId
POST /api/v1/workspaces/:slug/projects/:key/tasks/:number/timer
GET  /api/v1/timer
POST /api/v1/timer/stop
POST /api/v1/workspaces/:slug/projects/:key/tasks/:number/links
DELETE /api/v1/workspaces/:slug/projects/:key/tasks/:number/links/:linkId
GET  /api/v1/workspaces/:slug/projects/:key/tasks/:number/feed
GET  /api/v1/workspaces/:slug/projects/:key/board
GET  /api/v1/workspaces/:slug/my-tasks
GET  /api/v1/workspaces/:slug/search
POST /api/v1/workspaces/:slug/projects/sample
GET  /api/v1/invites/:token
POST /api/v1/invites/:token/accept
```

`POST /api/v1/workspaces` takes `{ "name", "slug"? }` (the name trimmed to 1 to 100 characters, the slug 3 to 48 lowercase
letters, digits and hyphens) and answers `201` with `{ "workspace": { "id", "name", "slug", "role", "createdAt" } }`: the
caller is its `owner`. Without a slug it is built from the name by transliteration (`Мій простір` is `mii-prostir`), and a taken
built slug gets `-2`, `-3`. A slug the client sent that is taken is `409` `CONFLICT` with `details` `{ "slug": "SLUG_TAKEN" }`.
`GET /api/v1/workspaces` answers `200` with `{ "workspaces", "lastWorkspaceSlug" }`: only the workspaces of the caller, each with the caller's role,
and the slug of the one opened last (`null` if none). `GET /api/v1/workspaces/:slug` answers `200` with `{ "workspace" }` and remembers it as the
last opened; `PATCH` takes `{ "name"?, "slug"? }` (at least one) and is for an `owner` or an `admin`: a `member` or `guest` gets `403` `FORBIDDEN`, a taken slug
`409` `SLUG_TAKEN`. A workspace of someone else and a missing one are the same `404`.

`GET .../members` lists the members (`userId`, `name`, `email`, `role`, `joinedAt`) for every role, sorted by role and joining date.
`GET .../projects/:key/members?query=` lists, for the mention autocomplete, the people who can open the project (the owner, admins and members of the workspace and the guests of that project; `userId`, `name`, `email`, `role`), by name, at most 20; `query` (at most 100 characters) is a part of the name, any case. A guest of the project may call it; a guest of another project gets `404`.
`PATCH` takes `{ "role": "admin" | "member" | "guest" }` and `DELETE` removes a member: an `owner` manages everybody but themselves, an `admin`
only members and guests, never the owner or another admin (`403` `FORBIDDEN`); nobody becomes `owner`. `DELETE .../members/me` leaves the
workspace; the owner cannot (`409` `OWNER_CANNOT_LEAVE`). A user who is not in the workspace is `404`.

`DELETE /api/v1/workspaces/:slug` is for the `owner` only and takes `{ "name" }`, the name of the workspace as stored: it answers `204` and
removes the workspace with its memberships (the accounts stay), `400` with `details` `{ "name": "INVALID" }` for another name, `403` for any other role,
and every former member gets `404` on it afterwards. `POST .../transfer` takes `{ "userId" }` of a current member and answers `200` with `{ "workspace" }`
as the caller now sees it: that member becomes the `owner` and the caller an `admin`, in one transaction. A user who is not a member is `404`,
the caller's own id is `400`, any role but `owner` is `403`.
`POST .../invites` is for an `owner` or an `admin` and takes `{ "role", "expiresInDays"?, "maxUses"? }`: the role is `admin`, `member` or
`guest` (an `admin` may give only the last two, else `403` `FORBIDDEN`), the days 1, 7 (the default) or 30, `maxUses` 1 (the default) or `null`
for unlimited. It answers `201` with `{ "invite", "token" }`: the token is shown once and only its hash is stored, so the web app builds
`/invite/<token>` from it. `GET` lists the active invites (not revoked, expired or used up), newest first, with the role, expiry, uses and creator;
`DELETE .../invites/:id` revokes one (`204`). A member or a guest gets `403`, an invite of another workspace `404`.

`GET /api/v1/workspaces/:slug/audit` is for the `owner` and `admin`; a member, a guest and a stranger get the same `404`. It answers the audit log of the
workspace, newest first, with `page` and `pageSize` as the admin's log does, and an event has the same shape: `actor` and `target` are `null` when the account is gone or the event has no
account target, `details` is an object of strings or `null`. Events: the workspace created, renamed (`from`, `to`), its slug changed, deleted (`name`, `slug`), ownership
transferred, an invite created, revoked or used (`inviteId`, `role`), a member's role changed (`from`, `to`), removed or left, a project created, archived, restored or deleted, a guest added to or removed from a project (`projectId`, `name`, `key`) or a project renamed (`projectId`, `key`, `from`, `to`). Each is written in the transaction of the
action, never holds a token or a link, and outlives a deleted workspace (which no route reads afterwards).

`POST .../projects` is for an `owner` or an `admin` and takes `{ "name", "key", "description"? }`: the key is 2 to 5 Latin capital letters, unique in the workspace and never changed
(another workspace may use the same one). It answers `201` with `{ "project" }`, `409` `CONFLICT` with `details` `{ "key": "KEY_TAKEN" }` for a used key, and `403` for a member or a guest.
`GET .../projects` lists the active and archived projects, oldest first, each with `taskCount` (its tasks outside the trash; the other project answers carry no count) and `isSaved`, for an owner, an admin and a member; a guest gets only the projects they were added to. `GET .../projects/:key` opens one:
a missing project, a project of another workspace, a project a guest was not added to and a stranger all get `404`, a malformed key `400`.
`GET`, `POST` and `DELETE .../projects/:key/guests` (`POST` takes `{ "userId" }`) are for an `owner` or an `admin`, archived projects included: only a member with the role `guest` can be added
(`422` `NOT_A_GUEST` otherwise, `409` if already added); a promoted guest loses the added projects, a member made a guest starts with none, and leaving or removal clears them.
`PATCH .../projects/:key` (`owner`, `admin`) takes `{ "name"?, "description"? }`; `POST .../archive` and `.../restore` (`owner`, `admin`) have no body and answer `200` with the project.
An archived project stays in the list and opens, but is read-only: a write into it, a rename included, answers `409` with the code `PROJECT_ARCHIVED`. `DELETE .../projects/:key` is
for the `owner`, takes `{ "key" }` of the project as the confirmation (`400` otherwise) and answers `204`; the key is free again. A rename, an archive, a restore and a delete go to the workspace log.
`POST .../projects` also takes `copyStatusesFrom`, the key of another project of the workspace (an archived one too): the new project gets its statuses instead of the default Backlog, To do, In progress, Review, Done, Canceled; an unknown or foreign key is `400` with `details` `{ "copyStatusesFrom": "INVALID" }`. It copies the labels of that project too (name and colour); without it the new project has none.

`GET .../labels` lists the labels of a project by name (`id`, `name`, `color`) for anyone who can open it, a guest included. `POST` (`{ "name", "color"? }`), `PATCH .../:id` (`{ "name"?, "color"? }`) and `DELETE .../:id` (`204`) are for an `owner`, an `admin` and a `member`; a guest gets `403`. The name is 1 to 30 characters and unique in the project ignoring case (`409` `CONFLICT` with `details` `{ "name": "NAME_TAKEN" }`), the colour one of the eight palette keys of the statuses (gray by default). A write on an archived project is `409` `PROJECT_ARCHIVED`, a label of another project or workspace `404`. Creating, renaming and deleting a label is sent to the project room as `label:created`, `label:updated` and `label:deleted`.

`GET .../statuses` lists the statuses of a project in board order (`id`, `name`, `color`, `category`) for anyone who can open it, a guest added to the project included. `POST` (`{ "name", "category", "color"? }`, added last), `PATCH .../:id` (`{ "name"?, "color"?, "category"? }`), `PATCH .../:id/position` (`{ "afterId" }`, `null` puts it first) and `DELETE .../:id?moveTo=<id>` are for an `owner` or an `admin`. The category is `backlog`, `unstarted`, `started`, `done` or `canceled`, the colour one of eight palette keys. A project always keeps an open and a `done` status: a change that would break it is `409` `STATUS_REQUIRED`, and every write on an archived project is `409` `PROJECT_ARCHIVED`. A status of another project or workspace is `404`, a `moveTo` or `afterId` that is not another status of the project `400`. A status that holds tasks is deleted only with `moveTo`: without it `400` `{ "moveTo": "REQUIRED" }`; the tasks move there and their closing time follows its category.

`GET .../task-templates` lists the templates of a project by name (`id`, `name`, `titlePrefix`, `description`, `labelIds`, `priority`, `estimateMinutes`, `points`) for anyone who can open it. `POST` (`{ "name", "titlePrefix"?, "description"?, "labelIds"?, "priority"?, "estimateMinutes"?, "points"? }`), `PATCH .../:id` (any of those; `labelIds` replaces the set) and `DELETE .../:id` (`204`) are for an `owner` and an `admin`; a member and a guest get `403`. The name is 1 to 60 characters and unique in the project ignoring case (`409` `NAME_TAKEN`); a label id that is not a label of the project is `400` `{ "labelIds": "INVALID" }`; a deleted label just leaves the template. `POST .../:id/tasks` (`{ "title", ... }`, the fields of a plain task create, all optional but the title) makes a task for an `owner`, an `admin` or a `member`: its title is the template's prefix, a space and the title, and `description`, `labelIds`, `priority`, `estimateMinutes` and `points` are the template's unless the request sends them (`null` and `[]` count as sent); a title over 200 characters with the prefix is `400` `{ "title": "TOO_LONG" }`. Writes on an archived project are `409` `PROJECT_ARCHIVED`, a template of another project or workspace is `404`. The templates are not copied with `copyStatusesFrom`. Creating, renaming and deleting a template is sent to the project room as `task-template:created`, `task-template:updated` and `task-template:deleted`; the web app refreshes the section and the «Шаблон» field of the open dialog on them.

`PATCH .../projects/:key` takes `sprintsEnabled` (owner and admin): sprints are off by default and the data is kept when they are switched off. `GET .../sprints` lists the sprints by number for anyone who can open the project (`id`, `number`, `name`, `goal`, `startDate`, `endDate`, `state`, `startPoints`, `completedPoints`). `POST` (`{ "name"?, "goal"?, "startDate"?, "endDate"? }`, `Sprint <n>` by default), `PATCH .../:id` and `DELETE .../:id` (`204`, the tasks go back to the backlog) work on a planned sprint only; `POST .../:id/start` makes it active (`409` `SPRINT_ALREADY_ACTIVE` while another is) and fixes `startPoints`; `POST .../:id/complete` (`{ "moveTo"? }`, a planned sprint, else `400` `{ "moveTo": "INVALID" }`) fixes `completedPoints` and moves the open tasks, subtasks included, to `moveTo` or the backlog. These routes are for an `owner`, an `admin` and a `member`; `409` `SPRINTS_DISABLED` while the project has sprints off, `409` `SPRINT_STATE` for a sprint in the wrong state. A task has `points` and `sprintId`, both set through `POST` and `PATCH .../tasks`: a sprint must be planned or active (`400` `{ "sprintId": "INVALID" }`), and a subtask takes the points and the sprint of its parent (`422` `NOT_FOR_SUBTASK` when a request sets them). `GET .../tasks` and `GET .../board` take `sprint`: sprint ids, `none`, `active` or `all`; the board without it shows the active sprint when sprints are on. `GET .../sprints/velocity` gives the last 10 completed sprints with `startPoints` and `completedPoints`; `GET .../sprints/:id/burndown?timeZone=Europe/Kyiv` (IANA, `UTC` by default) gives an active or completed sprint day by day, from its start date, as `scope`, `remaining` and `ideal` points, rebuilt from the task history (`409` `SPRINT_STATE` for a planned sprint). Both are for everyone who can open the project, guests included.

`GET .../analytics?weeks=8&tz=Europe/Kyiv` gives the numbers of a project for everyone who can open it, guests and an archived project included: `period` (`from`, `to`, `weeks`, `timeZone`), `tasks` (`total`, `byCategory`, `byPriority` with every category and priority listed, zeros included, and `overdue`: due before today and not closed), `throughput` (the tasks completed in each week of the period, oldest first), `cycleTime` (`tasks`, `averageMinutes`, `medianMinutes`), `spentMinutes` (the time entries of the period) and `sprints` (`null` with sprints off, else `velocity` and `active`: the active sprint with its `burndown`, or `null`). `weeks` is a whole number from 1 to 26 (8 by default) and the period ends with the current week; weeks start on Monday in the zone `tz` (IANA, `UTC` by default); a bad `weeks`, an unknown `tz` or a UTC offset such as `+02:00` is `400` `VALIDATION_FAILED`. Only top-level tasks count in `throughput` and `cycleTime` (subtasks count in `tasks`). A task is completed when it is in a `done` status; its completion is its last move into `done` from another category (else its close time), and its cycle runs from its first entry into a `started` category to that completion, so rework after a return from `done` counts; a task that never was started has no cycle. The history keeps the category of each move, so a status that changed its category later does not change the old numbers.

`GET .../analytics/workload?weeks=8&tz=Europe/Kyiv` (same `weeks` and `tz`, same period) is for the `owner` and the `admin`; a member or a guest gets `404`, as for a hidden project. It answers `{ workload }` with `period`, `people` and `unassigned`. A person has `openTasks`, `openEstimateMinutes` (the sum of their estimates), `overdueTasks`, `closedTasks` (closed in the period) and `loggedMinutes` (the time they logged in the period), plus `userId` and `name` (`null` once the account is gone); `people` is sorted by open tasks, then by open estimate, and lists only people with an open task, a closed one in the period or logged time. `unassigned` is one row of the same four task counts for the tasks without an assignee, always present. Every task counts, subtasks included.

`GET .../sprints/:id/time-report?tz=Europe/Kyiv` and `GET .../time-report?from=2026-12-01&to=2026-12-31` answer `{ report }` for anyone who can open the project, guests and an archived project included: `period`, `sprint` (`null` for the period, and `period.timeZone` too), `spentMinutes` (the team), `estimateMinutes`, `tasks` (a row per top-level task: `estimateMinutes`, `spentMinutes` with its subtasks, `differenceMinutes`) and `people` (`userId`, `name`, `spentMinutes` and `taskCount`, the number of different top-level tasks the person logged time on). A sprint counts the entries whose day is in its dates and whose task was in it that day by the task history (a planned sprint is `409`); the period needs `from` and `to`, at most 366 days apart (`400` otherwise). `owner` and `admin` see every person in `people`; a member or a guest sees only their own row, but the whole table and the team total. A running timer is not counted.

`GET .../tasks` lists the tasks of a project (`id`, `number`, `key`, `title`, `description`, `statusId`, `assigneeId`, `creatorId`, `dueDate`, `estimateMinutes`, `priority`, `parentId`, `parentKey`, `closedAt`, `subtaskProgress`, `labelIds`) and their `total` for anyone who can open it. Every query parameter is optional, a comma-separated list for several values of one filter: `statusId`, `category`, `assignee` (user ids, `me`, `none`), `labelId`, `priority`, `deadline` (`overdue`, `thisWeek`, `none`; the first two need `today=YYYY-MM-DD`, the date in the browser, else `400`), `search` (the title contains it, or the task number: `12`, `WEB-12`), `sort` (`number`, `title`, `status`, `priority`, `dueDate`, `estimate`, `createdAt`, `updatedAt`) with `direction`, and `page` with `pageSize` (50 by default, at most 100); without `page` it is every matching task, in board order without `sort`, with ties by number and empty deadlines and estimates last. `GET .../tasks/:number` opens one by its integer number. `POST` (`{ "title", "description"?, "assigneeId"?, "dueDate"?, "estimateMinutes"?, "priority"?, "parentId"?, "statusId"?, "labelIds"? }`) is for an `owner`, `admin` or `member`: the task gets the next number of the project, which a deleted task never gives back, and the status in `statusId` (a status of the project, else `400`) or the first open status; `labelIds` are checked like in `PATCH` and a bad one creates nothing. `PATCH` takes any of those fields, `statusId` and `labelIds` (the whole set of label ids of the project, which replaces the old one; `[]` clears it; an id that is not a label of the project is `400` with `details` `{ "labelIds": "INVALID" }`); a guest may send only `statusId` for a task assigned to them. `DELETE` is for an `owner`, an `admin` and the member who created the task; subtasks go with their parent. A subtask is a task with a `parentId` of a task of the same project, one level only; any other parent is `422` `INVALID_PARENT`, an assignee who cannot see the project `422` `INVALID_ASSIGNEE`. Removing a member, a member leaving, a demotion to guest and removing a guest from a project clear their assignments. Every change of a task is written to its history (one event per changed field, made by the caller) and is read through the feed. Writes on an archived project are `409` `PROJECT_ARCHIVED`.

`GET .../board` gives `{ statuses, tasks }` in one call, the statuses in board order and the tasks by rank, for anyone who can open the project; a `done` or `canceled` task closed more than 14 days ago is left out (the list still has it). `GET /api/v1/workspaces/:slug/my-tasks` gives `{ tasks }`, the tasks assigned to the caller from every active project of the workspace the caller can see (a guest: the projects they were added to; archived projects are left out, and so are `done` or `canceled` tasks closed more than 14 days ago), each row `{ task, project: { key, name }, status }`, ordered by the category of the status, then the deadline, then the priority. `POST .../tasks/:number/move` (`{ "statusId", "beforeId"?, "afterId"? }`) puts a card into a column and between two neighbours, the task above and the task below; the server computes the rank, so cards put into one place never share it. A change of status sets or clears `closedAt` and writes a history event. An `owner`, `admin` or `member` moves any card, a guest only a task assigned to them (`403`). A neighbour that is not another task of the project in that column, or stands in the wrong order, is `422` `INVALID_NEIGHBOUR`; a `statusId` of another project is `400`.

`POST /api/v1/workspaces/:slug/projects/sample` (an `owner` or `admin`, no body) answers `201` with the project, like a creation, and sends the same realtime event: a board of ten tasks in every status category, with subtasks, labels, priorities, due dates, estimates and markdown hints, in the language of the caller, who is the assignee. The key is the first free of `DEMO`, `DEMOA` to `DEMOZ` (the key allows letters only): the 28th sample is `409` `SAMPLE_KEYS_EXHAUSTED`; a member is `403`, another workspace `404`. The key of an archived sample is taken, that of a deleted one is free again; the sample is deleted like any project.

`GET /api/v1/workspaces/:slug/search?q=login&limit=10` answers `{ tasks, projects, comments }` for every role of the workspace: a guest finds only the projects they were added to, another workspace is `404`. `q` is 2 to 100 characters and `limit` a whole number from 1 to 50 (10 by default) for each group; a bad one is `400` `VALIDATION_FAILED`. A word matches by its beginning in the title or the description (every word of `q` is needed), a title similar to `q` matches despite a typo, and `WEB-12` puts that task first; a project is found by a part of its name or by its key; a comment is found when every word of `q` starts a word of its body, with no typo search. A task of the trash is never found, nor are its comments; archived projects and their tasks come last in their group with `isArchived: true`. A task is `{ id, number, key, title, status, project: { key, name }, isArchived, fragment }`, where `fragment` is the title, or the start of the description when only it has the words, cut into `{ text, isMatch }` pieces (plain text, never HTML); a project is `{ id, key, name, isArchived }`; a comment is `{ id, author, createdAt, task: { number, key, title }, project: { key, name }, isArchived, fragment }`, with `author` null when the account is gone and `fragment` the piece of the body around the words.

`GET .../tasks/:number/comments` lists the comments of a task, the oldest first, `page` and `pageSize` (50 by default, at most 100) like the audit log, for anyone who can open the project. `POST` (`{ "body" }`, markdown of 1 to 10 000 characters) is for everyone who can open it: a guest comments in the projects they were added to. `PATCH .../:commentId` is for the author only and marks the comment edited (`editedAt`) when the text changed; `DELETE` is for the author and for an `owner` or an `admin`, and deletes for good. Another member's comment answers `403`, a comment of another task or workspace `404`, a write on an archived project `409` `PROJECT_ARCHIVED`. The author is a bare `authorId`: it stays when the account goes. A comment mentions a person as `@[Name](user:<uuid>)` (outside code): whoever may open the project is told once with `comment_mention` (on an edit, only the people the text did not mention before) and watches the task unless they unwatched it by hand; the author, a stranger and an unknown id are ignored without an error.

`PUT .../tasks/:number/watch` and `DELETE` answer `204` and touch only the caller's own watching, for anyone who can open the project (an archived one too; a guest only in the projects they were added to); a task the caller cannot open or one in the trash is `404`, a malformed number `400`. The creator, the new assignee and the author of a comment watch a task by themselves; whoever unwatches by hand is not brought back by any of them, and only `PUT` watches again. A task answer carries `isWatching` and `watcherCount` (the people watching, not the ones who stopped), beside `isSaved`. A watching is deleted when its person loses access to the workspace or the project.

`GET .../tasks/:number/time-entries` lists the time entries of a task, the newest day first, for anyone who can open the project (an archived one too): `id`, `taskId`, `author` (`{ id, name }`, found by account so a person who left keeps their name, `null` when the account is gone), `date`, `minutes`, `note`, `createdAt`, `updatedAt`. `POST` (`{ "date", "minutes", "note"? }`) logs time as the caller: `date` is the calendar day in the client's time zone (`YYYY-MM-DD`, stored as sent), `minutes` a whole number from 1 to 1440, `note` up to 500 characters. `PATCH .../:entryId` (at least one of the three fields; a body that changes nothing sends no event) and `DELETE` (`204`, for good) are for the author only, an owner and an admin included (`403`). An `owner`, an `admin` and a `member` log time on any task of the project, a guest only on a task assigned to them (`403`); a write on an archived project is `409` `PROJECT_ARCHIVED`, a task or entry of another workspace `404`. Every task answer has `spentMinutes` (its own entries) and `spentWithSubtasksMinutes` (with the entries of its subtasks); deleting a task deletes its entries.

`POST .../tasks/:number/timer` (`{ "date" }`, the client's calendar day) starts the caller's timer and answers `200` `{ timer, entry }`, with the rights of logging time (a guest only on a task assigned to them `403`, an archived project `409`); a person has one timer across all workspaces, so a timer that runs on another task is stopped and saved first (`entry` is its entry, `null` when under a minute), and starting on the task that already has it changes nothing (two starts at once are retried, a second conflict is `409`). `GET /api/v1/timer` answers `{ timer }` (`id`, `startedAt`, `date`, and `task` with `id`, `number`, `title`, `projectId`, `projectKey`, `workspaceSlug`; `null` when nothing runs). `POST /api/v1/timer/stop` answers `{ entry }`: the whole minutes since the start as an entry of the caller on the task and `date` of the timer, with no upper limit; under a minute nothing is saved (`entry` is `null`); `404` when nothing runs. A project that is archived, a person who leaves, is removed or becomes a guest, and a guest removed from a project stop and save the timers they hold; a deleted task or project removes them with no entry. The nightly job for forgotten timers is not built yet.

`POST .../tasks/:number/links` (`{ "type": "blocks" | "relates" | "duplicates", "taskKey": "WEB-12" }`) links the task of the path to a task of the same workspace, in this or another project, and answers `201` `{ links }`: `blocks` makes the task of the path block the target, `duplicates` makes it a duplicate of the target (it does not close it), `relates` is stored once, so a repeat from either side is `409` `ALREADY_LINKED`. A task linked to itself is `422` `SAME_TASK`; a `blocks` link that would close a circle of any length is `422` `LINK_CYCLE`, both under `taskKey`; a bad key or type is `400`, an unknown or invisible target `404`, an archived project `409` `PROJECT_ARCHIVED`. A member, admin or owner links; a guest only a task assigned to them and a task of the same project (`403`). `DELETE .../links/:linkId` (`204`) removes a link of the task; the other end must be visible (`404`). `GET .../tasks/:number` answers `{ task, links }`, the links grouped as `blocks`, `blockedBy`, `relates`, `duplicates` and `duplicatedBy` (`id` of the link, `key`, `title`, `statusCategory`), a link to a task the reader cannot see left out. Every task carries `isBlocked`: true while a task that blocks it is not done or canceled. A change writes `link_added` or `link_removed` into the history of both tasks (the feed shows the other task as `{ key, title }`) and sends `task:updated` for both.

`GET .../tasks/:number/feed` is the history events and the comments of a task in one list, the newest first, for anyone who can open the project (an archived one too). `limit` (30 by default, at most 100) and `cursor` (the `nextCursor` of the previous page, `null` on the last one) cut the pages; nothing repeats or is skipped. A status and an assignee of an event come back as objects as they are now: a deleted status is `null` (the event keeps its `category`), and a person (`id`, `name`) is found even after they left the workspace. A change of the labels comes back as `labels` (`id`, `name`, `color`), before and after; a deleted label is missing from the list, and deleting a label writes no event. A malformed `cursor` or `limit` is `400`.

`GET /api/v1/invites/:token` is public and answers `200` with `{ "workspaceName", "role" }` of the link and nothing else. `POST .../accept` is for a signed-in user: it adds them
with the role of the link, spends one use and answers `200` with `{ "workspaceSlug" }`; a person who is already a member gets the slug and keeps their role, and no use is spent.
An unknown, revoked, expired or used-up link is the same `404` `NOT_FOUND` on both routes, so a caller cannot tell them apart; a one-use link accepted by several people at once admits one.

### Admin

```text
GET  /api/v1/admin/users
GET  /api/v1/admin/audit
POST /api/v1/admin/users/:id/ban
POST /api/v1/admin/users/:id/unban
POST /api/v1/admin/users/:id/reset-link
GET  /api/v1/admin/jobs
POST /api/v1/admin/jobs/:name/run
```

Only the server admin, the account whose email is `ADMIN_EMAIL`, may call these; anyone else, and everyone when
`ADMIN_EMAIL` is empty, gets `404`. `GET` takes `searchTerm` (matches the email or the name), `page` and `pageSize` (at most 100)
and answers `200` with `{ "users", "total", "page", "pageSize" }`, newest first; a user is
`{ "id", "email", "name", "createdAt", "bannedAt", "banReason" }`. `POST .../ban` takes `{ "reason" }` (1 to 500
characters) and answers `200` with `{ "user" }`: every session of the account is closed in the same transaction, and
the admin cannot ban themself (`400` `CANNOT_BAN_SELF`). `POST .../unban` clears the ban. The login of a banned account
answers the same `401` as a wrong password; its refresh and `me` answer `401`. `POST .../reset-link` takes no body and answers `201` with
`{ "token", "expiresAt" }` (an unknown account is `404`, the admin's own account `403` `CANNOT_RESET_ADMIN_LINK`): the token is shown once and only its hash is stored, so the web app builds
`/reset/<token>` from it; the link works once for 24 hours, and a new link replaces the account's unused ones. The admin's own link is made by the `admin:reset-link` script.
`GET .../audit` answers the audit log of the accounts, newest first, with `page` and `pageSize` (at most 100): `{ "events", "total", "page", "pageSize" }`,
an event is `{ "id", "type", "actor", "target", "reason", "details", "createdAt" }` (`details` is `null` here) for a password change, logging out everywhere, a reset link made or used, a ban
and an unban; it holds no password, token or link, and the events are written in the transaction of the action.
`GET .../jobs` answers `{ "jobs" }`, a job per scheduler of each queue: `{ "queue", "name", "pattern", "nextRunAt", "lastRun", "lastError" }`; the last run is `{ "finishedAt", "durationMs", "result" }` with the `{ "summary", "counts" }` the job returned, the last error `{ "failedAt", "message" }`, both `null` for a job that never ran. `POST .../jobs/:name/run` takes no body, queues the job at once and answers `202` `{ "queue", "name" }` (an unknown name is `404`, a manual run of the job already waiting or running `409`); the request is written to the account audit log.
Both audit logs take the same optional filters, combined with AND: `q` (a part of the name or the email of the actor or the target, or of the `details`, in any letter case), `type` (event types separated by a comma), `actorId`, and `from` and `to` (days `YYYY-MM-DD` in UTC, both included; `from` after `to` is `400`); `total` and the pages count the found events.

### Password reset

```text
GET  /api/v1/password-reset/:token
POST /api/v1/password-reset/:token
```

Public and limited to 10 requests per 15 minutes per address: the token is the credential. `GET` answers `200` with `{ "expiresAt" }` while the
link is valid. `POST` takes `{ "password" }` (8 to 128 characters), answers `204` and closes every session of the account; of two
parallel requests only one succeeds. An unknown, an expired and a used link get the same `404` `NOT_FOUND`. A banned account stays banned.

### System

```text
GET /api/v1
GET /api/v1/health
```

`GET /api/v1/health` answers `200` with `{ "status": "ok", "timestamp": "<ISO>" }` when the database
and Redis answer and `503` when one does not.

### Real-time

A Socket.IO server on the same port, at the path `/api/socket.io` (the dev server proxies it with the rest of
`/api`). The client connects with `io({ path: '/api/socket.io', auth: { token } })`, the access token of the
REST API; a missing, invalid or expired token, a closed session and a banned account are refused with the
`connect_error` message `UNAUTHORIZED`, and after a refresh the client connects again with the new token. A
connected client is in its personal room and asks for the others with an acknowledged event: `workspace:join`
`{ workspaceId }` (owner, admin or member) and `project:join` `{ projectId }` (a member, or a guest added to
that project); the answer is `{ ok: true }` or `{ ok: false }`, the same for a stranger's room and an unknown one.
Several API instances share the rooms through Redis. A tab leaves a project room with `project:leave` `{ projectId }`.
Whenever a socket joins a project room, leaves it or disconnects, the room gets `project:presence` `{ projectId, users: [{ id, name }] }`: everyone with a live socket in it, one entry per person. The project header shows the others as a stack of avatars.

After a change is saved, the API sends an event with the entity of the REST response: `project:created`,
`project:updated`, `project:archived`, `project:restored` and `project:deleted` to the room of the workspace;
`status:created`, `status:updated`, `status:moved`, `status:deleted`, `task:created`, `task:updated`,
`task:moved`, `task:deleted`, `task:restored`, `trash:changed`, `comment:created`, `comment:updated`, `comment:deleted`, `time-entry:created`, `time-entry:updated` and `time-entry:deleted` to the room of the project; `timer:started` `{ timer }` and `timer:stopped` `{ taskId, entry }` to every tab of the person (their personal room, with no `originId`); `project:resync` when a change touches many tasks
(the client refetches the board). Every payload sent for a request has `originId`, the tab id the request carried in the header (the timer events and the entry saved by a stop of the server have none)
`X-Tab-Id` (a UUID the tab makes once; `null` without one), so the tab that made the change can skip the event.
A person who loses access (removed, demoted to guest, a guest removed from a project, a deleted project or
workspace) leaves the rooms they lost and gets `access:revoked` `{ workspaceId, projectId }` in the personal room.
A ban, log out everywhere, a password change or reset and the expiry of the access token end the sockets of the user: `session:ended` `{ reason }` (`session-revoked` or `token-expired`) arrives first, then the server disconnects the client, which refreshes its token and connects again.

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

`code` is one of `VALIDATION_FAILED`, `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `OWNER_CANNOT_LEAVE`, `NOT_A_GUEST`,
`INVALID_CREDENTIALS`, `CANNOT_BAN_SELF`, `INVALID_PARENT`, `INVALID_ASSIGNEE`, `NOT_FOUND`, `CONFLICT`, `TOO_MANY_REQUESTS`, `SERVICE_UNAVAILABLE` and `INTERNAL`; an optional `details` maps a field to its field error code (`REQUIRED`, `TOO_SHORT`, `TOO_LONG`, `INVALID_EMAIL`, `INVALID`, `EMAIL_TAKEN`, `SLUG_TAKEN`, `WRONG_PASSWORD`), for a failed validation, a taken email or slug and a wrong current password. A
client error without a code of its own, such as a body over the size limit, keeps its status and
gets `BAD_REQUEST`. An
unexpected error is answered as `500` `INTERNAL` with a fixed message: no stack trace reaches the
client.

## 📜 Logs and the Request Id

Every answer carries `X-Request-Id`: the UUID the client sent in that header, or a new one. The API writes one log line per request (method, path without the query string, status, time in ms, the request id, the user and the workspace when there are any) and the errors; bodies, cookies and tokens are never logged. In development a line is readable, in production every line is JSON. A successful `/health` is logged at `debug` only.

## 🌙 Background Jobs

The API process runs a BullMQ worker for the queue `maintenance`. Three jobs are scheduled in Redis, so each runs once a
night at 03:00 UTC however many API instances are up (the schedule is registered on every start and never duplicated);
a failed job is retried 3 times with a growing delay, and is logged with its error. If Redis is down when the API
starts, the API still starts and the worker connects when Redis is back. BullMQ keeps its keys under the prefix `atrium`
(`atrium-test` in tests) on the same `REDIS_URL`; there is no new setting.

| Job                     | What it does                                                                                                                                                                                                                     |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cleanup-expired`       | Deletes the expired refresh tokens; the invites 30 days after they expired or were revoked; the password reset links that expired or were used at once (the audit log keeps the history). One log line gives the count per table |
| `stop-forgotten-timers` | Stops a time-tracking timer that has run for more than 12 hours; its time entry is exactly 12 hours from the start                                                                                                               |
| `trash-purge`           | Deletes for good the tasks that have been in the trash for more than 30 days, with their subtasks, in batches of 500; one log line gives the total                                                                               |

## 🧱 Architecture Notes

- `packages/shared` is the contract: the API validates and documents with its zod schemas, the web
  app parses responses with the same ones. An app never imports from another app.
- In the API, `common/` holds what NestJS instantiates (modules, providers, the filter) with what
  belongs to it; `shared/` holds code without DI. Features live in `modules/<group>/<name>/` (groups
  `identity`, `workspaces`, `tracker`) as flat files
  with role suffixes, a part of a feature in a sub-folder of its own.
- Services throw NestJS's own HTTP exceptions; the global `AllExceptionsFilter` maps their status to
  a code of the envelope.
- The web app keeps server state in TanStack Query and styles in CSS Modules with design tokens: no
  UI kit, no utility CSS framework. The components live in `packages/ui`, which is built by Vite
  like `shared` and ships one stylesheet; every string of the interface comes from the i18n locales.
- `AGENTS.md` is the entry point for AI agents; `ai/` holds the repo maps, the rules, the decisions
  with their reasons and the workflow.
