# @atrium/backup

💾 The backup app: a NestJS process without HTTP that dumps the database every night. It is apart
from the API, so a backup runs when the API does not.

- **Where the code lives**: [the map](../../ai/map/backup.md).
- **Why a separate app**: decision `backups-in-a-separate-app`.

## ⚙️ Environment

The app reads `apps/backup/.env` when it exists. `apps/backup/.env.sample` lists every key; every
key is required, none has a default.

| Key            | What it is                                                                           |
| -------------- | ------------------------------------------------------------------------------------ |
| `NODE_ENV`     | `development`, `test` or `production`                                                |
| `LOG_LEVEL`    | `fatal`, `error`, `warn`, `info`, `debug`, `trace` or `silent`                       |
| `DATABASE_URL` | the database to dump, the one of the API; Prisma parameters such as `schema` are cut |
| `REDIS_URL`    | the Redis of the API, so that its admin screen sees the job                          |
| `BACKUP_DIR`   | the folder of the dumps, made when missing                                           |

## 🏁 Run it

The app needs `pg_dump` and `psql` of the server's major or newer on `PATH`; an older `pg_dump`
stops the start. In development it runs in Docker, from the repo root:

```bash
docker compose -f docker-compose.dev.yml --profile backup up -d --build backup
docker compose -f docker-compose.dev.yml logs -f backup
```

The dumps appear in the git-ignored `.backups/`. `pnpm db:up` does not start the app, `pnpm db:down`
stops it. On Linux make the folder first (`mkdir .backups`): the app runs as the user `node` (1000),
and a folder Docker makes belongs to root. `pnpm dev` leaves the app out.

With the client of Postgres installed, `pnpm --filter @atrium/backup dev` runs it on the host.

The image (`Dockerfile`, built from the repo root) takes `pg_dump`, `psql`, `pg_restore` and `libpq`
of `postgres:16-alpine`: a dump made by a newer client may not load into an older server.

## 🌙 The job

`db-backup` of the BullMQ queue `backups` runs at 02:00 UTC. The server admin sees it in the web
app, with its last result (file, size, duration) and last error, and can run it on demand; a run
asked for while the app is down waits for it. It writes `pg_dump --format=custom` to
`atrium-<UTC time>.dump`, through a `.part` file renamed at the end. A failed run is retried 3
times; one dump runs at a time; a run cut off by a killed process fails instead of starting again.
The dumps are not removed or copied elsewhere yet.

A dump is restored with `pg_restore` as the user who made it, or with `--no-owner`:

```bash
pg_restore --exit-on-error --dbname=<empty database> atrium-<UTC time>.dump
```

## 🚀 Scripts

| Script             | What it does                                            |
| ------------------ | ------------------------------------------------------- |
| `dev`              | runs the app and restarts it on a change                |
| `build`, `start`   | compiles to `dist/`, runs the build                     |
| `typecheck`        | `tsc --noEmit`                                          |
| `test`             | unit tests, without Postgres, Redis or `pg_dump`        |
| `test:coverage`    | the same, fails under the coverage thresholds           |
| `test:integration` | a real dump and restore; needs Postgres, Redis, clients |

Without the clients on the host the integration test runs in the build stage of the image, against
the `pnpm db:up` services:

```bash
docker build -f apps/backup/Dockerfile --target build -t atrium-backup-test .
docker run --rm --network atrium_default \
  -e DATABASE_URL=postgresql://atrium:atrium@postgres:5432/atrium -e REDIS_URL=redis://redis:6379 \
  atrium-backup-test pnpm --filter @atrium/backup test:integration
```
