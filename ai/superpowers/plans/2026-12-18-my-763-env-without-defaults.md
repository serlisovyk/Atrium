# Env without defaults, the schema split by domain

**Goal:** MY-763. The API starts only when every variable is set; a missing or empty one stops the
start and is named. The constants of the schema live in `common/config`, and the transform is built
from small functions. A startup change only (no endpoint, no screen), so there is no spec.

## Author's answers (issue, 2026-12-18)

1. No defaults anywhere: `NODE_ENV`, `LOG_LEVEL`, `PORT`, `TRUST_PROXY` have none; the value for
   development must not surface in production.
2. An empty value is allowed only where it means "off" (the issue's example is `ADMIN_EMAILS`);
   decided below (empty `ADMIN_EMAIL` means no admin).

## Decided (author accepted all four recommendations, 2026-12-18)

1. **`ADMIN_EMAIL` (not renamed here; `ADMIN_EMAILS` is MY-762).** The key is required, an empty
   value means "no admin" (today's `adminEmail: null`). The key absent is an error like any other,
   so a forgotten line is not a silent "no admin".
2. **`LOG_LEVEL` leaves `env.constants.ts` to a file of its own.** `common/logger` also uses it (the
   level of a request line), so it cannot move into `common/config`; it stays in
   `shared/constants/log.constants.ts` (a one-line edit of `shared/constants/index.ts`, the only
   edit there).
3. **`TRUST_PROXY` required**, `0` means no proxy (as today's default value, now written in `.env`).
4. **A schema rule changes.** `ai/rules/architecture/api.md` says no part of the schema is
   extracted; the issue asks for the transform split into `toAppConfig` / `toAuthConfig` / ... The
   rule becomes: the rule of each variable stays inline in the one flat schema (the error names the
   real variable); only the transform is built from named functions.

## Design

Author's added decision: the files of `common/config` are named after the folder
(`config.schema.ts`, `config.types.ts`, `config.utils.ts`, `config.constants.ts`); `validateEnv`
goes inside `config.utils.ts`; exported names do not change. Docs naming the old paths are updated
in the `docs:` commit.

- `config.schema.ts`: no `.default(...)`, no `.optional()`. Every key is required; a missing key
  fails with its name (zod reports "expected ... received undefined" at the path). Empty string:
  `z.coerce.number()` turns `''` into `0`, so `PORT=` would pass as 0 (rejected by `min`), but
  `TRUST_PROXY=` would pass as 0 silently: the numbers are read with a `z.string().min(1)` first,
  then coerced, so an empty value is an error naming the variable. Only `ADMIN_EMAIL` keeps its `''`
  branch (decision 1). The schema ends with `.transform(toAppEnv)`.
- `config.types.ts`: `RawEnv = z.input`-side shape of the parsed object (`z.output` of the object
  before the transform), `AppEnv` stays the result type of `toAppEnv` (the schema type no longer
  carries it, so `AppEnv` is declared there as the return type of the transform; `getEnv` keeps its
  signature).
- `config.utils.ts`: `toAppConfig`, `toAuthConfig`, `toQueueConfig` (database and redis are one-line
  objects built in `toAppEnv`), `toAppEnv`; `getEnv` stays; `validateEnv` moves here from
  `validate-env.ts` (no role suffix, so no file of its own). `index.ts` re-exports from
  `config.utils`.
- `shared/constants/env.constants.ts` moves to `common/config/config.constants.ts` with what only
  the schema uses: `NODE_ENV`, `QUEUE_PREFIX`, `TEST_QUEUE_PREFIX`, `MIN_PORT`, `MAX_PORT`,
  `JWT_SECRET_MIN_LENGTH`, the protocol and trailing-slash patterns. Gone: `DEFAULT_LOG_LEVEL`,
  `DEFAULT_PORT`. `log.constants.ts` holds `LOG_LEVEL` (decision 2).
- `logLevel` is `env.LOG_LEVEL` as is; the test run states its own level in the test env.

## Everything that starts the API or reads the env must set all nine variables

`NODE_ENV, LOG_LEVEL, PORT, TRUST_PROXY, DATABASE_URL, REDIS_URL, WEB_URL, JWT_ACCESS_SECRET, ADMIN_EMAIL`
(the list is the keys of `.env.sample`).

- `tests/support/env.ts` (new): one `TEST_ENV` object with all of them; `setup-env.ts` stubs from
  it, `redis.ts`, `redis-io.adapter.spec.ts`, `socket-adapter.setup.spec.ts` and
  `validate-env.spec.ts` spread it instead of repeating four literals. `setup-integration-env.ts`
  fills the missing ones the same way (`??=`, so the CI values win).
- `.github/workflows/ci.yml`: the `integration` and `e2e` jobs set every variable (the `check` job
  runs only unit tests, which stub their own). `apps/web/e2e/playwright.config.ts`: `REQUIRED_ENV`
  and the API `webServer.env` carry the rest (`PORT` and `WEB_URL` already come from it; `NODE_ENV`,
  `LOG_LEVEL`, `TRUST_PROXY`, `ADMIN_EMAIL` added with fixed test values). `apps/web/README.md`: its
  command line.
- `prisma.config.ts` reads only `DATABASE_URL` through `process.env`, never the schema;
  `postinstall: prisma generate` does not load it, so nothing changes there (checked by a fresh
  `pnpm install`).
- `docker-compose.dev.yml` starts only Postgres and Redis, not the API: unchanged.

## Steps

1. `docs:` this plan.
2. `refactor:` tests first: `validate-env.spec.ts` rewritten for the required variables (each
   missing key named, `PORT` among them; empty value; no default anywhere), seen red; then the
   schema, the split, the constants move, the test env helper and its users, CI, the Playwright
   config.
3. `docs:` `.env.sample` (no "default"), the API README (every variable is required, the full list),
   the root and web READMEs, `ai/rules/architecture/api.md` (Configuration: no default in code; the
   transform split), `ai/skills/self-review.md` (a default in the env schema is a finding),
   `ai/map/api` if it names the moved constants, `manual-api-check.md` command line, the plans
   index.

## Verification

The checks of `AGENTS.md`, the API integration suite on a throwaway Postgres and Redis (ports 15670,
16670), and by hand: the API started with all variables and with each one removed in turn (the error
names it, not its value), the `ADMIN_EMAIL=` case, `pnpm install` and `prisma generate` with an
empty env, one request with curl.
