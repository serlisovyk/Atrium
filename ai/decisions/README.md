# Decisions

Durable project decisions: why a choice was made, with a date. One decision per file, named
`YYYY-MM-DD-<slug>.md`. Format: a title, a `Date: ... · Status: ...` line, then `Context` →
`Decision` → `Consequences`; short and specific (about 30 lines, `ai/rules/docs.md`), rejected
alternatives with their reason, no check logs.

How this differs from `ai/rules/`: **rules** state what to do now (current law, rewritten as it
changes). **Decisions** state _why_, with a date. A record's text is not rewritten or deleted; only
its `Status` line changes.

The point: an agent (or a human) does not relitigate settled questions or "helpfully" restore
something that was deliberately rejected.

## Status

- `accepted`: in force and built.
- `accepted (not implemented)`: agreed now, built by a later task; that task sets it to `accepted`.
- `superseded by <file>`: replaced by a newer record; its line in the index moves to a Superseded
  group.

## Changing a decision

A refinement or a reversal is a **new record** that restates what stays in force, so the reader needs
only the newest one. The old record only changes its `Status` line to `superseded by <file>`.

## When to add a record

Propose one as soon as the decision surfaces, without being asked, and only for:

- a standing constraint ("we will not do X", "always / never Y");
- a feature the author deliberately rejected, in a dated record of its own;
- a tradeoff accepted over a named alternative, one a future agent would likely undo;
- a goal agreed now and built later (`accepted (not implemented)`);
- a convention chosen where an obvious alternative existed.

Not decisions: one-off task details, plain current-state facts, a choice nobody would reverse,
anything `ai/rules/` and the maps (`ai/map.md`, `ai/map/`) already cover. Do not create noise
records.

## Records

The records in force, by theme; a Superseded group lists the replaced records, each
with the record that replaced it.

### Project and process

- [A monorepo with the backend inside](2026-12-04-monorepo-with-backend-inside.md)
- [pnpm workspaces, no task runner](2026-12-04-pnpm-workspaces-without-task-runner.md)
- [Tests are committed with their code](2026-12-05-tests-commit-with-code.md)
- [Merge locally into `main`, no pull requests](2026-12-04-local-merge-without-pr.md)
- [The repo map is split by area](2026-12-06-map-split-by-area.md)
- [A rules file or a map over its limit becomes a folder of files by topic](2026-12-11-rules-and-maps-split-into-folders.md)
- [Dependabot opens the dependency updates, no automerge](2026-12-15-dependabot-for-dependency-updates.md)
- [Playbooks live in `ai/skills/`, Claude Code reaches them through thin wrappers](2026-12-18-playbooks-in-ai-skills-wrapped-for-claude-code.md)
- [Small issues, one branch each](2026-12-05-small-issues-one-branch.md)
- [The task template names no tracker](2026-12-18-task-template-without-a-tracker.md)
- [Playwright lives in the web app and starts its own servers](2026-12-05-playwright-in-the-web-app.md)
- [No email, links instead of letters](2026-12-04-no-email-links-instead.md)

### API and data

- [REST with a generated OpenAPI document](2026-12-04-rest-and-openapi.md)
- [zod schemas in the shared package](2026-12-04-zod-schemas-in-shared-package.md)
- [Shared schemas: a file per resource](2026-12-06-shared-schema-file-per-resource.md)
- [Prisma as the ORM](2026-12-04-prisma-orm.md)
- [The audit logs are searched with ILIKE, without a search column or an index](2026-12-13-audit-search-by-ilike.md)
- [Search on PostgreSQL full-text search and `pg_trgm`, no search service](2026-12-15-postgres-full-text-search.md)
- [Own fractional ranks, sorted with `COLLATE "C"`](2026-12-07-own-fractional-ranks.md)
- [Decorator metadata and CommonJS output in the API](2026-12-04-nest-decorator-metadata.md)
- [The API is laid out like swoosh-backend](2026-12-04-api-layout-after-swoosh.md)
- [The import order of the API is checked by ESLint, by the role of the file, utilities right after swagger](2026-12-11-api-import-order-utils-after-swagger.md)
- [The parts of a feature of the API live in sub-folders of the feature](2026-12-10-api-subfeatures-in-the-parent-folder.md)
- [The features of the API are grouped by domain](2026-12-10-api-domain-groups.md)
- [The demo seed writes in virtual time and moves the dates of the demo rows in one step](2026-12-15-demo-seed-moves-demo-dates-in-one-step.md)
- [Who a person is in a workspace and which project they see is read in two leaf services](2026-12-10-leaf-access-services.md)
- [A model is queried only through the service of its owner, and a transaction is not passed along](2026-12-14-transactions-through-run-transaction.md)
- [One repository per model, inside the owner module; the access leaf keeps its own reads](2026-12-14-repository-per-model-access-leaf.md)
- [The cascade leaf writes `task` through its own repository](2026-12-15-cascade-leaf-writes-own-repository.md)
- [Soft delete with an explicit filter, not a Prisma extension](2026-12-15-soft-delete-with-an-explicit-filter.md)
- [The health check queries the database and Redis](2026-12-08-health-checks-database-and-redis.md)
- [One structured logger, `nestjs-pino`, for technical logs only](2026-12-15-pino-logger.md)
- [Socket.IO with a Redis adapter](2026-12-08-socket-io-with-redis-adapter.md)
- [The Socket.IO Redis adapter is common infrastructure, set by `setupSocketAdapter`](2026-12-10-socket-adapter-lives-in-common-redis.md)
- [Real-time events after saving, with the tab id](2026-12-09-realtime-events-after-saving.md)
- [Internal events go through `@nestjs/event-emitter`](2026-12-15-internal-events-through-event-emitter.md)
- [Notifications are deleted when access is lost, not filtered when read](2026-12-16-notifications-deleted-on-access-loss.md)
- [Notifications are their own stage, made by a queue job and collapsed in the API](2026-12-16-notifications-through-a-queue.md)
- [A manual unwatch is remembered on the row, and nothing watches for the person again](2026-12-17-task-watchers-remember-unwatch.md)
- [A mention in a comment names a person by id, and beats the watching notification](2026-12-18-mentions-keyed-by-id.md)
- [Scheduled jobs are BullMQ job schedulers, run by a worker in the API process](2026-12-15-bullmq-job-schedulers-over-nest-schedule.md)
- [Sockets end with the session](2026-12-09-sockets-end-with-the-session.md)
- [Presence is read from the live sockets of the room](2026-12-09-presence-from-live-sockets.md)
- [API tests live outside `src`, by kind](2026-12-05-api-tests-outside-src.md)
- [Errors are translated by code, in the web app](2026-12-05-errors-translated-by-code.md)
- [Our own JWT auth](2026-12-04-own-jwt-auth.md)
- [The design of the auth tokens](2026-12-05-auth-tokens.md)
- [The access token carries the session id](2026-12-05-access-token-session-id.md)
- [Rate limit counters live in Redis, fail open, behind an optional proxy count](2026-12-15-rate-limits-in-redis-fail-open.md)
- [One origin in production, behind a reverse proxy](2026-12-15-one-origin-behind-a-proxy.md)
- [Workspace slugs: transliterated, unique, suffixed](2026-12-05-workspace-slugs.md)
- [The server admin is set by an env variable](2026-12-04-server-admin-by-env.md)
- [A ban is two fields of the user](2026-12-05-ban-fields-on-user.md)
- [The audit log is append-only in the database, and holds no foreign keys](2026-12-06-audit-log-append-only-trigger.md)
- [Audit events carry a details object and may have no target](2026-12-06-audit-event-details.md)
- [Statuses with categories, one set per project](2026-12-07-statuses-with-categories.md)
- [Task history is its own table, apart from the audit log](2026-12-08-task-history-apart-from-audit.md)
- [The task feed resolves ids when it is read](2026-12-09-task-feed-resolves-ids-on-read.md)
- [Labels of a task are replaced as a whole and leave no history when a label is deleted](2026-12-09-task-labels.md)
- [Sprints live inside a project and are switched on in its settings](2026-12-11-sprints-inside-the-project.md)
- [Time is kept per person, by the client's calendar day, and the sums are computed](2026-12-11-time-is-kept-per-person-by-client-day.md)
- [A person has one timer across workspaces, and a stop makes the time entry](2026-12-11-one-timer-per-person.md)

### Web app

- [A Vite + React SPA, no server rendering](2026-12-04-vite-react-spa-over-nextjs.md)
- [Own components and CSS Modules](2026-12-04-own-components-and-css-modules.md)
- [TanStack Query owns server state](2026-12-04-tanstack-query-for-server-state.md)
- [The axios instance, the token in Zustand, a refresh without a Web Lock](2026-12-05-axios-instance-and-shared-refresh.md)
- [One query client sets what a mutation refreshes and when a query retries](2026-12-06-query-client-defaults.md)
- [dnd-kit for dragging cards and columns](2026-12-09-dnd-kit-for-drag-and-drop.md)
- [Real-time events only invalidate the web cache](2026-12-09-events-invalidate-the-cache.md)
- [TanStack Router with file-based routes](2026-12-04-tanstack-router.md)
- [Route guards live in the router](2026-12-05-route-guards-in-the-router.md)
- [React Hook Form and i18next](2026-12-04-react-hook-form-and-i18next.md)
- [A form is a schema and a field array](2026-12-05-config-driven-forms.md)
- [`packages/ui` is built by Vite like `shared`](2026-12-04-ui-package-built-like-shared.md)
- [Visual style "Clarity": black, white and orange, white on dark orange buttons](2026-12-07-visual-style-white-on-dark-orange.md)
- [Relative imports inside a feature, aliases across](2026-12-05-relative-imports-inside-a-feature.md)
- [`shared/session` apart from `shared/api`, components in `components/`](2026-12-06-session-area-and-components-folder.md)
- [Ready hooks in `queries/` return `isPending`, keys in `API_QUERY_KEYS`](2026-12-06-hooks-return-ispending.md)
- [One toast store in `shared/toast`, shown by a host in the base layout](2026-12-06-shared-toast-store.md)
- [The toast goes into the open modal dialog](2026-12-12-toast-lives-in-the-open-dialog.md)
- [Recent tasks, titles included, are kept in `localStorage`: a named exception to the storage rule](2026-12-16-recent-tasks-in-local-storage.md)
- [react-markdown is the single markdown renderer, without raw HTML](2026-12-08-react-markdown-single-renderer.md)
- [GitHub-flavoured markdown in the one renderer, with task items as checkboxes](2026-12-14-gfm-in-the-markdown-renderer.md)
- [Charts are our own SVG components in `packages/ui`](2026-12-12-own-svg-charts.md)

### Product modules

- [A markdown-first editor](2026-12-04-markdown-first-editor.md) (not implemented)
- [A hand-written planner algorithm](2026-12-04-hand-written-planner-algorithm.md) (not implemented)
- [Chat and calls stay ideas; team availability is part of the planner phase](2026-12-16-chat-and-calls-are-ideas-availability-in-the-planner.md)

### Superseded

- [Chat and calls are ideas, not phases](2026-12-11-chat-and-calls-are-ideas.md): replaced by [Chat and calls stay ideas; team availability is part of the planner phase](2026-12-16-chat-and-calls-are-ideas-availability-in-the-planner.md)
- [Auth rate limits per address, in memory](2026-12-05-auth-rate-limits.md): replaced by [Rate limit counters live in Redis, fail open, behind an optional proxy count](2026-12-15-rate-limits-in-redis-fail-open.md)
- [One repository per model, inside the owner module](2026-12-14-repository-per-model.md): replaced by [One repository per model, inside the owner module; the access leaf keeps its own reads](2026-12-14-repository-per-model-access-leaf.md)
- [A model is read and written only through the service of its owner](2026-12-11-model-owner-services.md): replaced by [A model is queried only through the service of its owner, and a transaction is not passed along](2026-12-14-transactions-through-run-transaction.md)
- [The import order of the API is checked by ESLint, by the role of the file](2026-12-10-api-import-order-by-role.md): replaced by [The import order of the API is checked by ESLint, by the role of the file, utilities right after swagger](2026-12-11-api-import-order-utils-after-swagger.md)
- [Visual style "Clarity" in black, white and orange](2026-12-06-visual-style-black-white-orange.md): replaced by [Visual style "Clarity": black, white and orange, white on dark orange buttons](2026-12-07-visual-style-white-on-dark-orange.md)
- [Visual style "Clarity", with lucide icons in `packages/ui` too](2026-12-05-visual-style-clarity-lucide-in-ui.md): replaced by [Visual style "Clarity" in black, white and orange](2026-12-06-visual-style-black-white-orange.md)
- [Visual style "Clarity": Geologica, teal, rounded panels](2026-12-05-visual-style-clarity.md): replaced by [Visual style "Clarity", with lucide icons in `packages/ui` too](2026-12-05-visual-style-clarity-lucide-in-ui.md), then by [Visual style "Clarity" in black, white and orange](2026-12-06-visual-style-black-white-orange.md)
- [axios with a BaseService and interceptors](2026-12-05-axios-base-service.md): replaced by [The axios instance, the token in Zustand, a refresh without a Web Lock](2026-12-05-axios-instance-and-shared-refresh.md)
- [The health check queries the database](2026-12-04-health-checks-database.md): replaced by [The health check queries the database and Redis](2026-12-08-health-checks-database-and-redis.md)
- [Vitest, TDD and a limited end-to-end suite](2026-12-04-vitest-tdd-and-limited-e2e.md): replaced by [Tests are committed with their code](2026-12-05-tests-commit-with-code.md)
- [Ready hooks over TanStack Query in `queries/`, keys in `API_QUERY_KEYS`](2026-12-06-queries-layer-and-api-query-keys.md): replaced by [Ready hooks in `queries/` return `isPending`, keys in `API_QUERY_KEYS`](2026-12-06-hooks-return-ispending.md)
- [Audit events are append-only and hold no foreign keys](2026-12-06-audit-events-without-foreign-keys.md): replaced by [The audit log is append-only in the database, and holds no foreign keys](2026-12-06-audit-log-append-only-trigger.md)
- [The demo seed goes through the services, and only its past dates through its own repository](2026-12-15-demo-seed-through-services.md): replaced by [The demo seed writes in virtual time and moves the dates of the demo rows in one step](2026-12-15-demo-seed-moves-demo-dates-in-one-step.md)
