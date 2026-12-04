# The API is laid out like swoosh-backend

Date: 2026-12-04 · Status: accepted

## Context

The first API skeleton had `config/` with `loadEnv` and `AppModule.register(env)`, `db/`, `lib/errors`
with its own `AppError` classes, and role folders inside every folder. The author reviewed it against
his NestJS project swoosh-backend (`github.com/serlisovyk/swoosh-backend`), whose practices he likes,
and asked for the same shape. He chose flat files over the role folders that `packages/shared` and
`apps/web` keep.

## Decision

- `src/common/<name>/` holds what NestJS instantiates (`config`, `prisma`, `errors`) with what belongs
  to it; `src/shared/` holds code without DI (`setup`, `constants`); features live in
  `src/modules/<name>/`.
- Files lie flat with their role suffix (`errors.constants.ts`, `system.swagger.ts`), a test next to
  its file; every imported folder has an `index.ts`.
- `@nestjs/config` reads the env: `common/config` wraps its `forRoot` with `validateEnv` in our own
  `ConfigModule`, the env grouped by domain (`app`, `database`), read through
  `getEnv(configService, 'app.PORT')`. The schemas stay zod, the repo's validation library, not
  swoosh-backend's `class-validator`. swoosh-backend keeps the env in `shared/config` and the
  `forRoot` options in `AppModule`; the author asked to gather all of it in `common/config`.
- `get<Name>Config` in `<name>.config.ts` returns options, `setup<Name>(app)` in `<name>.setup.ts`
  changes the app.
- Services throw NestJS's HTTP exceptions; `AllExceptionsFilter` maps their status to a code of the
  envelope. The home-made `AppError` classes are gone.
- `PrismaService` moved from `src/db/` to `src/common/prisma/`; the rest of `prisma-orm` stands.

## Consequences

- The layout rules differ by package: role and unit folders in `packages/shared` and `apps/web`, flat
  files in `apps/api` (`ai/rules/architecture.md`).
- A new env variable is a line in its domain schema and in `groupEnvByDomain`, never a direct
  `process.env` read.
- An error code without an HTTP status of its own needs a new record: the filter knows only statuses.
