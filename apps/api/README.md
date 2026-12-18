# @atrium/api

🧩 The Atrium REST API: NestJS on PostgreSQL through Prisma, with Redis for rate limits, the BullMQ
queues and the Socket.IO gateway.

- **Contract**: every route is under `/api/v1`. The paths, bodies, status codes and who may call a
  route are the generated OpenAPI document: Swagger UI at `/docs`, the document at `/openapi.json`.
- **Where the code lives**: [the map of the API](../../ai/map/api/README.md).
- **Run it together with the web app**: the quick start in [the root README](../../README.md).

## ⚙️ Environment

The API reads `apps/api/.env` when it exists. `apps/api/.env.sample` lists every key with its meaning
and default; create the file with real values, at least:

```bash
DATABASE_URL=postgresql://atrium:atrium@localhost:5432/atrium
REDIS_URL=redis://localhost:6379
WEB_URL=http://localhost:5173
JWT_ACCESS_SECRET=<at least 32 random characters>
```

The URLs point at the database and the Redis of `pnpm db:up`. The env is validated at startup: a
missing or malformed value stops the API at once and names every offending key, never its value.

## 🐳 Docker and the database

`pnpm db:up` starts the dev PostgreSQL 16 (port `5432`; the user, the password and the database are
all `atrium`) and Redis 7 (port `6379`), each with its data in a named volume; `pnpm db:down` stops
them. A fresh database needs the Prisma migrations before the API can store anything:

```bash
pnpm --filter @atrium/api exec prisma migrate deploy
```

The Prisma CLI reads `DATABASE_URL` from `apps/api/.env` when the file exists; a `DATABASE_URL` set in
the shell wins over it. After a change to a model in `prisma/models/`, `prisma migrate dev` creates a
migration and `pnpm --filter @atrium/api exec prisma generate` refreshes the client.

## 🚀 Scripts

Run from the repo root as `pnpm --filter @atrium/api <script>`; the console scripts need the built API
(`pnpm build`) and a reachable database.

| Script             | What it does                                                                              |
| ------------------ | ----------------------------------------------------------------------------------------- |
| `dev`              | the API in watch mode on `http://localhost:3000` (also started by `pnpm dev`)             |
| `build`, `start`   | builds to `dist/`; runs the built API                                                     |
| `admin:reset-link` | prints `<WEB_URL>/reset/<token>` for the server admin (needs `ADMIN_EMAIL` and `WEB_URL`) |
| `maintenance:run`  | runs the nightly maintenance at once, without the queue, and prints what it did           |
| `demo:seed`        | fills an empty, migrated database with demo data (below)                                  |
| `test`             | unit and e2e tests, no database (`test:watch`, `test:coverage` are its variants)          |
| `test:integration` | integration tests on a database                                                           |
| `typecheck`        | `tsc --noEmit`                                                                            |

`admin:reset-link` exists because the API refuses a reset link for the admin's own account on purpose:
an admin who cannot sign in makes theirs from the console.

Integration tests use the database of `DATABASE_URL` (and the Redis of `REDIS_URL`, default
`redis://localhost:6379`); the tests do not read `apps/api/.env`, the variables come from the shell:

```bash
DATABASE_URL=postgresql://atrium:atrium@localhost:5432/atrium pnpm --filter @atrium/api test:integration
```

### 🌱 Demo data

`pnpm demo:seed` (also at the repo root) creates the studio «Зерно» with its people, roles, invites,
bans, journals and a tracker with seven weeks of history (projects, sprints, tasks, comments, time).
It refuses to run with `NODE_ENV=production`. Everything it creates is marked as test data (emails
`@demo.test`, workspace slugs `demo-…`); run again, it changes nothing, and `pnpm demo:seed --reset`
deletes the demo data and creates it again, leaving everything else.

All demo people share `DEMO_PASSWORD` (default `demo-pass-123`). Set `ADMIN_EMAIL=admin@demo.test`
before the first run to get the admin and the bans and reset links in its log; any other
`ADMIN_EMAIL` skips them. The command prints the logins at the end:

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

## 🌐 Production

The web app and the API share **one origin**: a reverse proxy serves both on one domain, so the API
needs no CORS (`enableCors` is never called). Build the web app (`pnpm --filter @atrium/web build`),
serve it as static files and route by path, for example with nginx:

```nginx
location /api/ {
  proxy_pass http://127.0.0.1:3000;   # REST and Socket.IO (/api/socket.io)
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection $connection_upgrade;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
location / { root /srv/atrium/web; try_files $uri /index.html; }
```

Set `NODE_ENV=production` (the refresh cookie becomes `Secure`, so the domain must be served over
https) and `TRUST_PROXY=1` for one proxy, so the rate limits see the client address from
`X-Forwarded-For`. `$connection_upgrade` is the usual nginx `map` of `$http_upgrade`.

## 🔔 Real-time

A Socket.IO server on the same port, at the path `/api/socket.io` (the dev server proxies it with the
rest of `/api`; several API instances share the rooms through Redis). The client connects with the
access token of the REST API in `auth: { token }`; a missing, invalid or expired token, a closed
session and a banned account are refused with the `connect_error` message `UNAUTHORIZED`, and after
a refresh the client connects again with the new token.

- A connected client is in its personal room and asks for the others with `workspace:join`
  `{ workspaceId }` (owner, admin or member) and `project:join` `{ projectId }` (a member, or a guest
  added to that project); the answer is `{ ok: true }` or `{ ok: false }`, the same for a stranger's
  room and an unknown one. `project:leave` leaves a project room.
- Whenever a socket joins a project room, leaves it or disconnects, the room gets `project:presence`
  `{ projectId, users }`: everyone with a live socket in it, one entry per person.
- After a change is saved, the API sends an event with the entity of the REST response to the room of
  the workspace or the project, or to the personal room. Every payload sent for a request has
  `originId`, the tab id the request carried in the `X-Tab-Id` header (a UUID the tab makes once), so
  the tab that made the change can skip the event. The event names and payloads are in the `realtime`
  topic of [`@atrium/shared`](../../packages/shared/README.md).
- A person who loses access (removed, demoted to guest, a guest removed from a project, a deleted
  project or workspace) leaves the rooms they lost and gets `access:revoked` in the personal room. A
  ban, a log out everywhere, a password change or reset and the expiry of the access token end the
  sockets of the user: `session:ended` `{ reason }` arrives first, then the server disconnects the
  client, which refreshes its token and connects again.

## ❌ Error format

Every error is answered in one envelope; `code` is a stable code the web app branches on, the codes
are in the `errors` topic of [`@atrium/shared`](../../packages/shared/README.md):

```json
{
  "error": {
    "code": "SERVICE_UNAVAILABLE",
    "message": "Database is unavailable"
  }
}
```

An optional `details` maps a field to its field error code, for a failed validation, a taken email or
slug and a wrong current password. A client error without a code of its own, such as a body over the
size limit, keeps its status and gets `BAD_REQUEST`. An unexpected error is answered as `500`
`INTERNAL` with a fixed message: no stack trace reaches the client. A rate limit answers `429`
`TOO_MANY_REQUESTS` with `Retry-After` in seconds.

## 📜 Logs and the request id

Every answer carries `X-Request-Id`: the UUID the client sent in that header, or a new one. The API
writes one log line per request (method, path without the query string, status, time in ms, the
request id, the user and the workspace when there are any) and the errors; bodies, cookies and tokens
are never logged. In development a line is readable, in production every line is JSON. A successful
`/health` is logged at `debug` only. The health check queries the database and Redis and answers
`503` when one of them is down.

## 🌙 Background jobs

The API process runs a BullMQ worker for the queue `maintenance`. Three jobs are scheduled in Redis,
so each runs once a night at 03:00 UTC however many API instances are up (the schedule is registered
on every start and never duplicated); a failed job is retried 3 times with a growing delay, and is
logged with its error. If Redis is down when the API starts, the API still starts and the worker
connects when Redis is back. BullMQ keeps its keys under the prefix `atrium` (`atrium-test` in
tests) on the same `REDIS_URL`. The server admin sees the schedule, the last result and the last
error of each job in the web app and can run one on demand.

| Job                     | What it does                                                                                                                                                                                                                     |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cleanup-expired`       | Deletes the expired refresh tokens; the invites 30 days after they expired or were revoked; the password reset links that expired or were used at once (the audit log keeps the history). One log line gives the count per table |
| `stop-forgotten-timers` | Stops a time-tracking timer that has run for more than 12 hours; its time entry is exactly 12 hours from the start                                                                                                               |
| `trash-purge`           | Deletes for good the tasks that have been in the trash for more than 30 days, with their subtasks, in batches of 500; one log line gives the total                                                                               |

The `notify` queue turns assignments, status changes, comments, mentions in comments, added guests
and accepted invites into notifications, pushed to the open tab as `notification:created`.
