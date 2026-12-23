# Decisions

Durable project decisions: why a choice was made, with a date. One decision per file, named
`YYYY-MM-DD-<slug>.md`. Format: a title, a `Date: ... · Status: ...` line, then `Context` →
`Decision` → `Consequences`; short and specific (about 50 lines, `ai/rules/docs.md`), rejected
alternatives with their reason, no check logs.

How this differs from `ai/rules/`: **rules** state what to do now (current law, rewritten as it
changes). **Decisions** state _why_, with a date. Only records in force are kept
(`only-decisions-in-force`): a record's text is not rewritten, except to drop the name of a deleted
record or to mark the point a newer record replaced; a replaced record is deleted.

The point: an agent (or a human) does not relitigate settled questions or "helpfully" restore
something that was deliberately rejected.

## Status

- `accepted`: in force and built.
- `accepted (not implemented)`: agreed now, built by a later task; that task sets it to `accepted`.
- `partly superseded by <file>`: a newer record replaced one point of it; the rest stands.

## Changing a decision

A refinement or a reversal is a **new record** that restates what stays in force, so the reader
needs only the newest one. The old record is deleted (git keeps it) and the records that named it
drop the name. If the old one still holds a point the new one does not restate, it stays with the
status `partly superseded by <file>` until nothing in it is in force.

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

The records in force, by theme.

### Project and process

- [A monorepo with the backend inside](2026-12-04-monorepo-with-backend-inside.md)
- [pnpm workspaces, no task runner](2026-12-04-pnpm-workspaces-without-task-runner.md)
- [LF line endings in the whole repo, on every OS](2026-12-18-lf-line-endings.md)
- [Tests are committed with their code](2026-12-05-tests-commit-with-code.md)
- [Coverage thresholds per package, enforced by `verify:full`](2026-12-21-coverage-thresholds-per-package.md)
- [Merge locally into `main`, no pull requests](2026-12-04-local-merge-without-pr.md)
- [The full chain once per hand-over, one line-by-line review](2026-12-19-full-chain-once-one-review.md)
  (partly superseded)
- [A branch checks the format of its changed files only](2026-12-19-verify-formats-changed-files.md)
- [A branch lints its changed files and tests its affected packages](2026-12-20-verify-lints-and-tests-the-change.md)
  (partly superseded)
- [The agent walks the self-review, `main` is checked once per merge batch](2026-12-20-agent-self-review-one-check-per-merge-batch.md)
- [The repo map is split by area](2026-12-06-map-split-by-area.md)
- [A rules file or a map over its limit becomes a folder of files by topic](2026-12-11-rules-and-maps-split-into-folders.md)
  (partly superseded)
- [Only the decision records in force are kept](2026-12-18-only-decisions-in-force.md)
- [The map is navigation only](2026-12-18-map-is-navigation-only.md)
- [Dependabot opens the dependency updates, no automerge](2026-12-15-dependabot-for-dependency-updates.md)
- [CodeQL analyses the code, GitHub scans for secrets, no gitleaks](2026-12-22-codeql-and-github-secret-scanning.md)
- [Accessibility is checked by a JSX lint and by axe](2026-12-22-accessibility-checked-by-lint-and-axe.md)
- [ESLint and Prettier stay, Biome is not added](2026-12-20-eslint-and-prettier-over-biome.md)
- [Playbooks live in `ai/skills/`, Claude Code reaches them through thin wrappers](2026-12-18-playbooks-in-ai-skills-wrapped-for-claude-code.md)
- [Small issues, one branch each](2026-12-05-small-issues-one-branch.md)
- [The task template names no tracker](2026-12-18-task-template-without-a-tracker.md)
- [Playwright lives in the web app and starts its own servers](2026-12-05-playwright-in-the-web-app.md)
- [No email, links instead of letters](2026-12-04-no-email-links-instead.md)

### API and data

- [REST with a generated OpenAPI document](2026-12-04-rest-and-openapi.md)
- [zod schemas in the shared package](2026-12-04-zod-schemas-in-shared-package.md)
- [Shared schemas: a file per resource](2026-12-06-shared-schema-file-per-resource.md)
- [Files live in an S3-compatible storage, addressed by keys](2026-12-22-s3-file-storage.md):
  presigned upload, keys instead of URLs, SeaweedFS for development and CI.
- [Prisma as the ORM](2026-12-04-prisma-orm.md) (partly superseded)
- [The audit logs are searched with ILIKE, without a search column or an index](2026-12-13-audit-search-by-ilike.md)
- [Search on PostgreSQL full-text search and `pg_trgm`, no search service](2026-12-15-postgres-full-text-search.md)
- [Own fractional ranks, sorted with `COLLATE "C"`](2026-12-07-own-fractional-ranks.md)
- [The board has no page and no cap](2026-12-20-board-without-a-page.md)
- [Decorator metadata and CommonJS output in the API](2026-12-04-nest-decorator-metadata.md)
- [The API is laid out like swoosh-backend](2026-12-04-api-layout-after-swoosh.md)
- [The import order of the API is checked by ESLint, by the role of the file, utilities right after swagger](2026-12-11-api-import-order-utils-after-swagger.md)
- [The parts of a feature of the API live in sub-folders of the feature](2026-12-10-api-subfeatures-in-the-parent-folder.md)
- [The features of the API are grouped by domain](2026-12-10-api-domain-groups.md) (partly
  superseded)
- [The server admin area of the API is one group, `admin`](2026-12-19-api-admin-group.md)
- [Every module of the API belongs to a group, and a group is imported through its index](2026-12-19-api-activity-platform-groups.md)
- [There is no demo seed in the repository](2026-12-18-no-demo-seed-in-the-repository.md)
- [Who a person is in a workspace and which project they see is read in two leaf services](2026-12-10-leaf-access-services.md)
- [A model is queried only through the service of its owner, and a transaction is not passed along](2026-12-14-transactions-through-run-transaction.md)
  (partly superseded)
- [One repository per module, named after it; the methods of a repository and of a service are named by the layer](2026-12-18-repository-per-module-and-method-names-by-layer.md)
- [One repository per model, inside the owner module; the access leaf keeps its own reads](2026-12-14-repository-per-model-access-leaf.md)
  (partly superseded)
- [The cascade leaf writes `task` through its own repository](2026-12-15-cascade-leaf-writes-own-repository.md)
- [Soft delete with an explicit filter, not a Prisma extension](2026-12-15-soft-delete-with-an-explicit-filter.md)
- [The health check queries the database and Redis](2026-12-08-health-checks-database-and-redis.md)
- [One structured logger, `nestjs-pino`, for technical logs only](2026-12-15-pino-logger.md)
- [Socket.IO with a Redis adapter](2026-12-08-socket-io-with-redis-adapter.md) (partly superseded)
- [A room join has no reply](2026-12-20-room-join-has-no-reply.md)
- [The Socket.IO Redis adapter is common infrastructure, set by `setupSocketAdapter`](2026-12-10-socket-adapter-lives-in-common-redis.md)
- [Real-time events after saving, with the tab id](2026-12-09-realtime-events-after-saving.md)
- [Internal events go through `@nestjs/event-emitter`](2026-12-15-internal-events-through-event-emitter.md)
- [The internal event bus is typed by the event name; every event is awaited](2026-12-20-typed-event-bus.md)
- [Notifications are deleted when access is lost, not filtered when read](2026-12-16-notifications-deleted-on-access-loss.md)
- [Notifications are their own stage, made by a queue job and collapsed in the API](2026-12-16-notifications-through-a-queue.md)
- [A manual unwatch is remembered on the row, and nothing watches for the person again](2026-12-17-task-watchers-remember-unwatch.md)
- [A mention in a comment names a person by id, and beats the watching notification](2026-12-18-mentions-keyed-by-id.md)
- [Scheduled jobs are BullMQ job schedulers, run by a worker in the API process](2026-12-15-bullmq-job-schedulers-over-nest-schedule.md)
- [Sockets end with the session](2026-12-09-sockets-end-with-the-session.md)
- [Presence is read from the live sockets of the room](2026-12-09-presence-from-live-sockets.md)
- [A project room is left by an event, a workspace room is not](2026-12-20-rooms-left-by-event-for-projects.md)
- [API tests live outside `src`, by kind](2026-12-05-api-tests-outside-src.md)
- [Integration specs in parallel, a database and a Redis database per worker](2026-12-19-parallel-integration-per-worker-resources.md)
- [Errors are translated by code, in the web app](2026-12-05-errors-translated-by-code.md)
- [Our own JWT auth](2026-12-04-own-jwt-auth.md) (partly superseded)
- [A person gets in over HTTP through a Passport strategy](2026-12-23-passport-strategies.md)
- [Sign-in through a provider: Passport strategies, no linking by email](2026-12-23-oauth-providers.md)
- [The design of the auth tokens](2026-12-05-auth-tokens.md)
- [The access token carries the session id](2026-12-05-access-token-session-id.md)
- [Personal access tokens for AI clients](2026-12-21-personal-access-tokens.md)
- [The API is an MCP server on `@nestjs/mcp`, tools beside the controllers](2026-12-21-mcp-endpoint.md)
- [Rate limit counters live in Redis, fail open, behind an optional proxy count](2026-12-15-rate-limits-in-redis-fail-open.md)
- [One origin in production, behind a reverse proxy](2026-12-15-one-origin-behind-a-proxy.md)
- [Workspace slugs: transliterated, unique, suffixed](2026-12-05-workspace-slugs.md)
- [The server admins are set by an env variable](2026-12-19-server-admins-by-env.md)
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
- [Route and dialog data is warmed through the query cache, not the router's](2026-12-19-route-data-warmed-through-the-query-cache.md)
- [One query client sets what a mutation refreshes and when a query retries](2026-12-06-query-client-defaults.md)
- [dnd-kit for dragging cards and columns](2026-12-09-dnd-kit-for-drag-and-drop.md)
- [Real-time events only invalidate the web cache](2026-12-09-events-invalidate-the-cache.md)
  (partly superseded)
- [TanStack Router with file-based routes](2026-12-04-tanstack-router.md)
- [The web budget measures the entry and the route chunks apart](2026-12-18-bundle-budget-entry-and-route-chunks.md)
  (partly superseded)
- [The route chunk budget is 400 kB](2026-12-23-route-js-budget-400-kb.md)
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
- [The web tests get their timeouts from the global config](2026-12-19-web-test-timeouts-are-global.md)

### Product modules

- [A markdown-first editor](2026-12-04-markdown-first-editor.md) (not implemented)
- [A hand-written planner algorithm](2026-12-04-hand-written-planner-algorithm.md) (not implemented)
- [Chat and calls stay ideas; team availability is part of the planner phase](2026-12-16-chat-and-calls-are-ideas-availability-in-the-planner.md)
- [A task edit conflict is checked by `updatedAt`](2026-12-21-task-edit-conflict-by-updated-at.md):
  optional `expectedUpdatedAt`, one conditional write, `409 TASK_EDIT_CONFLICT` with the current
  task.
- [An upload is confirmed by the API, one flow for every file](2026-12-22-uploads-are-confirmed-by-the-api.md):
  presigned POST to `tmp/`, a checked and processed object under the permanent key (partly
  superseded).
- [A file is read by a link signed by the hour, and removed by a job](2026-12-22-file-links-signed-by-the-hour.md):
  presigned `GET` for one to two hours, stable within an hour; a job and a nightly sweep remove.
- [A picture of a text is swept by searching the texts](2026-12-23-pictures-in-texts.md):
  `atrium-file:<id>`, no table of usages; a guest sees the pictures of the texts they read.
- [A picture of another site is not loaded in a text](2026-12-23-external-pictures-not-loaded.md):
  shown as a link with the alt text, so that site learns nothing of who reads.
- [Backups are made by a separate Nest app](2026-12-23-backups-in-a-separate-app.md)
- [A deleted account removes the row of the user](2026-12-23-account-deletion-removes-the-row.md):
  not anonymised; the work stays without a person, deleted ids are refused by the guard from Redis.
