# @atrium/api

🧩 The Atrium REST API: NestJS on PostgreSQL through Prisma, with Redis for rate limits, the BullMQ
queues and the Socket.IO gateway, and an S3-compatible storage for files.

- **Contract**: every route is under `/api/v1`. The paths, bodies, status codes and who may call a
  route are the generated OpenAPI document: Swagger UI at `/docs`, the document at `/openapi.json`.
- **Where the code lives**: [the map of the API](../../ai/map/api/README.md).
- **Run it together with the web app**: the quick start in [the root README](../../README.md).

## ⚙️ Environment

The API reads `apps/api/.env` when it exists. `apps/api/.env.sample` lists every key with its
meaning; every key is required, none has a default (the `GITHUB_*` and `GOOGLE_*` keys may be
empty). Create the file with real values:

```bash
NODE_ENV=development
LOG_LEVEL=debug
PORT=3000
TRUST_PROXY=0
DATABASE_URL=postgresql://atrium:atrium@localhost:5432/atrium
REDIS_URL=redis://localhost:6379
WEB_URL=http://localhost:5173
JWT_ACCESS_SECRET=<at least 32 random characters>
ADMIN_EMAILS=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
S3_ENDPOINT=http://localhost:8333
S3_REGION=us-east-1
S3_BUCKET=atrium
S3_ACCESS_KEY_ID=atrium
S3_SECRET_ACCESS_KEY=atrium-secret
S3_FORCE_PATH_STYLE=true
```

The addresses point at the database, the Redis and the storage of `pnpm db:up`. The env is validated
at startup: a missing, empty or malformed value stops the API at once and names every offending key,
never its value.

## 🔑 Sign-in through GitHub

Optional: with `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` empty it is off and its routes answer
`404`; one of them alone stops the start. To turn it on:

1. On GitHub open **Settings → Developer settings → OAuth Apps → New OAuth App**.
2. Fill in: **Application name** any, for example `Atrium (dev)`; **Homepage URL** the value of
   `WEB_URL` (`http://localhost:5173`); **Authorization callback URL**
   `http://localhost:5173/api/v1/auth/oauth/github/callback`, that is
   `<WEB_URL>/api/v1/auth/oauth/github/callback`.
3. **Register application**, then **Generate a new client secret** (it is shown once).
4. Put the client ID and the secret into `apps/api/.env` and restart the API.
5. With the API and the web app running open `http://localhost:5173/api/v1/auth/oauth/github`.

Production needs its own OAuth App: an app has one callback URL.

## 🔑 Sign-in through Google

Optional in the same way: `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, both or neither. To turn it
on:

1. In the [Google Cloud console](https://console.cloud.google.com/) create or pick a project and
   open **Google Auth Platform**; on the first visit fill in the app name and a support email and
   choose the **External** audience.
2. Under **Clients** choose **Create client**, type **Web application**, and add the **Authorized
   redirect URI** `http://localhost:5173/api/v1/auth/oauth/google/callback`, that is
   `<WEB_URL>/api/v1/auth/oauth/google/callback`.
3. **Create**, and copy the client ID and the secret at once: the secret is shown only now.
4. Put them into `apps/api/.env` and restart the API.
5. With the API and the web app running open `http://localhost:5173/api/v1/auth/oauth/google`.

The API asks only for `openid email profile`, which needs no scope verification by Google.
`GET /api/v1/auth/oauth` lists the providers that are on.

## 🐳 Docker, the database and the storage

`pnpm db:up` starts the dev PostgreSQL 16 (port `5432`; the user, the password and the database are
all `atrium`) and Redis 7 (port `6379`), each with its data in a named volume; `pnpm db:down` stops
them. It also starts SeaweedFS, the S3-compatible storage (port `8333`, the access key `atrium`, the
secret `atrium-secret`) with the bucket `atrium`, which takes browser requests from
`http://localhost:5173` and drops the objects under `tmp/` after a day. A fresh database needs the
Prisma migrations before the API can store anything:

```bash
pnpm --filter @atrium/api exec prisma migrate deploy
```

The Prisma CLI reads `DATABASE_URL` from `apps/api/.env` when the file exists; a `DATABASE_URL` set
in the shell wins over it. After a change to a model in `prisma/models/`, `prisma migrate dev`
creates a migration and `pnpm --filter @atrium/api exec prisma generate` refreshes the client.

## 🚀 Scripts

Run from the repo root as `pnpm --filter @atrium/api <script>`; the console scripts need the built
API (`pnpm build`) and a reachable database.

| Script                      | What it does                                                                                                            |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `dev`                       | the API in watch mode on `http://localhost:3000` (also started by `pnpm dev`)                                           |
| `build`, `start`            | builds to `dist/`; runs the built API                                                                                   |
| `admin:reset-link`          | `pnpm admin:reset-link <email>` prints `<WEB_URL>/reset/<token>` for that server admin (the email is in `ADMIN_EMAILS`) |
| `maintenance:run`           | runs the nightly maintenance at once, without the queue, and prints what it did                                         |
| `test`                      | unit and e2e tests, no database (`test:watch`, `test:coverage` are its variants)                                        |
| `test:integration`          | integration tests on a database                                                                                         |
| `test:integration:affected` | only the integration specs the diff against `main` can affect (all, if a shared file changed)                           |
| `typecheck`                 | `tsc --noEmit`                                                                                                          |

`ADMIN_EMAILS` lists the server admins, separated by a comma without spaces (an empty value means
none; it replaces the old `ADMIN_EMAIL`: rename the line in an existing `.env`). `admin:reset-link`
exists because the API refuses a reset link for an account of the list on purpose: an admin who
cannot sign in makes theirs from the console.

Integration tests need the storage of `S3_ENDPOINT` with its bucket and take `DATABASE_URL` (and
`REDIS_URL`) as a template: the run migrates that database, copies it for each of the four workers
(`<name>_w<n>`, dropped at the end; the user must be allowed to create databases and the server must
have a `postgres` database) and gives each worker a Redis database of its number (`/1` to `/4`, so
keep those free). The tests do not read `apps/api/.env`, the variables come from the shell, and a
variable they do not need to point somewhere gets a test value:

```bash
DATABASE_URL=postgresql://atrium:atrium@localhost:5432/atrium pnpm --filter @atrium/api test:integration
```

On a branch `test:integration:affected` takes the same variables and runs the specs the changed
files map to, the uncommitted ones included (`src/modules/<group>/<feature>` to
`tests/integration/<group>/<feature>` and the `realtime-events` of the feature). It runs the whole
suite when a changed file is in `src/common/`, `src/shared/`, `src/app.*`, `src/main.ts`, `prisma/`,
`tests/support/`, `packages/shared/src/`, or is `vitest.config.mts`, `apps/api/package.json` or
`pnpm-lock.yaml`. `main` after a merge and CI run the whole suite.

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

For AWS S3 leave `S3_ENDPOINT` empty, set `S3_FORCE_PATH_STYLE=false` and give the key of
`S3_ACCESS_KEY_ID` the rights to put, get and delete the objects of the bucket, and `s3:ListBucket`
on the bucket: without it S3 answers `403` instead of `404` for a missing object, and a confirmation
without an upload becomes a `500`. The bucket is private and set up by hand: a CORS rule for `GET`
and `POST` from the web origin, and a lifecycle rule that expires the prefix `tmp/` after one day.

## 🤖 MCP

The API is an MCP server at `/api/v1/mcp` (Streamable HTTP). Create a personal token with the scopes
you want on the `/account/access-tokens` page, then give it to the client; the token is shown once.

```sh
claude mcp add --transport http atrium http://localhost:3000/api/v1/mcp \
  --header "Authorization: Bearer atr_..."
```

Cursor takes the same `url` and `headers` in its `mcp.json`. Claude Desktop reaches a server with a
static header through `mcp-remote`:

```json
{
  "mcpServers": {
    "atrium": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "http://localhost:3000/api/v1/mcp",
        "--header",
        "Authorization:${AUTH}"
      ],
      "env": { "AUTH": "Bearer atr_..." }
    }
  }
}
```

The tools, by the scope a token needs:

| Scope              | Tools                                                                    |
| ------------------ | ------------------------------------------------------------------------ |
| `account:read`     | `get-my-account`                                                         |
| `account:write`    | `update-my-settings`                                                     |
| `workspaces:read`  | `list-my-workspaces`, `get-workspace`, `get-workspace-audit`             |
| `workspaces:write` | `create-workspace`, `update-workspace`                                   |
| `projects:read`    | `list-projects`, `get-project`, `list-project-guests`                    |
| `projects:write`   | `create-project`, `update-project`, `archive-project`, `restore-project` |
| `projects:write`   | `add-project-guest`, `remove-project-guest`                              |
| `projects:read`    | `list-statuses`, `list-labels`, `list-sprints`                           |
| `projects:write`   | `create-status`, `update-status`, `reorder-status`, `delete-status`      |
| `tasks:read`       | `list-tasks`, `get-board`, `get-task`                                    |
| `tasks:write`      | `create-task`, `update-task`, `move-task`, `delete-task`                 |
| `members:read`     | `list-members`, `list-invites`                                           |
| `members:write`    | `change-member-role`, `remove-member`, `create-invite`, `revoke-invite`  |

A call without a token, with a revoked or an expired one answers `401`; a tool the token has no
scope for answers `403`. Behind the proxy also route `/.well-known/oauth-protected-resource/api/` to
the API.

## 🔔 Real-time

A Socket.IO server on the same port, at the path `/api/socket.io` (the dev server proxies it with
the rest of `/api`; several API instances share the rooms through Redis). The client connects with
the access token of the REST API in `auth: { token }`; a missing, invalid or expired token, a closed
session and a banned account are refused with the `connect_error` message `UNAUTHORIZED`, and after
a refresh the client connects again with the new token.

- A connected client is in its personal room and asks for the others with `workspace:join`
  `{ workspaceId }` (owner, admin or member) and `project:join` `{ projectId }` (a member, or a
  guest added to that project); a join has no reply, and a refusal is silent, the same for a
  stranger's room and an unknown one. `project:leave` leaves a project room.
- Whenever a socket joins a project room, leaves it or disconnects, the room gets `project:presence`
  `{ projectId, users }`: everyone with a live socket in it, one entry per person.
- After a change is saved, the API sends an event with the entity of the REST response to the room
  of the workspace or the project, or to the personal room. Every payload sent for a request has
  `originId`, the tab id the request carried in the `X-Tab-Id` header (a UUID the tab makes once),
  so the tab that made the change can skip the event. The event names and payloads are in the
  `realtime` topic of [`@atrium/shared`](../../packages/shared/README.md).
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

An optional `details` maps a field to its field error code, for a failed validation, a taken email
or slug and a wrong current password. A client error without a code of its own, such as a body over
the size limit, keeps its status and gets `BAD_REQUEST`. An unexpected error is answered as `500`
`INTERNAL` with a fixed message: no stack trace reaches the client. A rate limit answers `429`
`TOO_MANY_REQUESTS` with `Retry-After` in seconds.

## 📜 Logs and the request id

Every answer carries `X-Request-Id`: the UUID the client sent in that header, or a new one. The API
writes one log line per request (method, path without the query string, status, time in ms, the
request id, the user and the workspace when there are any) and the errors; bodies, cookies and
tokens are never logged. In development a line is readable, in production every line is JSON. A
successful `/health` is logged at `debug` only. The health check queries the database and Redis and
answers `503` when one of them is down.

## 🌙 Background jobs

The API process runs a BullMQ worker for the queue `maintenance`. Its jobs are scheduled in Redis,
so each runs once a day however many API instances are up, at 03:00 UTC or, for the reminders, at
06:00 UTC (the schedule is registered on every start and never duplicated); a failed job is retried
3 times with a growing delay, and is logged with its error. If Redis is down when the API starts,
the API still starts and the worker connects when Redis is back. BullMQ keeps its keys under the
prefix `atrium` (`atrium-test` in tests) on the same `REDIS_URL`. The server admin sees the
schedule, the last result and the last error of each job in the web app and can run one on demand.
The same list holds `db-backup` of the queue `backups`, run by
[the backup app](../backup/README.md).

| Job                        | What it does                                                                                                                                                                                                                                               |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cleanup-expired`          | Deletes the expired refresh tokens; the invites 30 days after they expired or were revoked; the password reset links that expired or were used at once (the audit log keeps the history). One log line gives the count per table                           |
| `stop-forgotten-timers`    | Stops a time-tracking timer that has run for more than 12 hours; its time entry is exactly 12 hours from the start                                                                                                                                         |
| `deadline-reminders`       | At 06:00 UTC tells the assignee `task_due_soon` (due date tomorrow, by the UTC date) and `task_overdue` (due date passed); once per due date, never for a closed task, the trash, an archived project or a task without an assignee                        |
| `trash-purge`              | Deletes for good the tasks that have been in the trash for more than 30 days, with their subtasks, in batches of 500; one log line gives the total                                                                                                         |
| `remove-abandoned-uploads` | Nightly removes the uploads that were not confirmed within a day: their objects in the storage and their rows, in batches of 100                                                                                                                           |
| `remove-orphaned-files`    | Nightly removes the files nothing uses: of a deleted workspace, replaced or removed avatars and icons, attachments that are removed or whose task is gone, confirmed files never set or attached within two days, and pictures no text has held for a week |

The `file-removal` queue removes the objects and rows of the files of a deleted workspace, of a
replaced or removed avatar, icon or attachment, and of the attachments of tasks deleted for good;
`remove-orphaned-files` finds what a lost or failed job left.

The `notify` queue turns assignments, status changes, comments, mentions in comments, added guests
and accepted invites into notifications, pushed to the open tab as `notification:created`. A user
can turn a type off (`/account/notification-preferences`): the job then skips them for that type.
