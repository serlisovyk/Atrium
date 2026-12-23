# Map: backup

`apps/backup`, the NestJS process without HTTP that dumps the database. The index is `ai/map.md`.

| File / folder                  | Holds                                                             |
| ------------------------------ | ----------------------------------------------------------------- |
| `src/main.ts`, `app.module.ts` | the application context, the root module                          |
| `src/common/config/`           | the env schema and `getEnv`                                       |
| `src/common/logger/`           | `nestjs-pino`                                                     |
| `src/common/queue/`            | the BullMQ connection, job defaults, job and worker error logs    |
| `src/modules/postgres/`        | runs `pg_dump` and `psql`, the version check on start, secrets    |
| `src/modules/database-backup/` | the job `db-backup`: schedule, processor, the dump file           |
| `tests/unit/`                  | without services; `tests/support/`: env, the integration app, SQL |
| `tests/integration/`           | a real dump and restore on Postgres and Redis                     |
| `Dockerfile`                   | the image, with the client of Postgres 16                         |

The queue and job names are in `packages/shared` (`backups`), read by `modules/admin/jobs` of the
API. Aliases: `@common/*`, `@modules/*`, `@app/module`, `@tests/*`. Env: `.env.sample`.
