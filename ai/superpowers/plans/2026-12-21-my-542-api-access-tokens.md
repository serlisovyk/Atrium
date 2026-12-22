# API: personal access tokens

**Goal:** MY-542. Tokens `atr_…` with scopes for the MCP endpoint. Spec:
`../specs/2026-12-21-my-542-api-access-tokens.md`. Follows `own-jwt-auth`, `auth-tokens`,
`repository-per-module-and-method-names-by-layer`, `shared-schema-file-per-resource`,
`audit-log-append-only-trigger`.

## Author's answers (final)

- 2026-12-09: scopes, no own OAuth server, a token never gives more than the user's own role
  (checked per request by the MCP endpoint like REST), a token works only on the MCP endpoint.
- 2026-12-21: `lastUsedAt` is written at most once a minute; a password change and `logout-all` **do
  not** revoke tokens (a token lives until revoked or expired, like a GitHub PAT; the security rule
  lists what `logout-all` ends and gets this line); the agent goes from the plan to the code without
  stopping; tests go into new specs.

## Design

- **Contract** (`packages/shared/src/access-tokens`): `ACCESS_TOKEN_SCOPE` (ten values, a pair per
  area), `ACCESS_TOKEN_PREFIX = 'atr_'`, `ACCESS_TOKEN_NAME_MAX_LENGTH`; schemas of the create body,
  list item, list response (`pageMetaSchema` + `accessTokens`: a list is paged, `ai/rules/api.md`),
  create response and `:id` params. Specs first. `AUDIT_EVENT_TYPE` gets `ACCESS_TOKEN_CREATED` /
  `ACCESS_TOKEN_REVOKED`.
- **Model** `AccessToken` (`prisma/models/identity/access-token.prisma`): fields of the task;
  `scopes` is an array of a Postgres enum `access_token_scope` (like `notification_type`);
  `onDelete: Cascade`; `@@index([userId])`; `tokenHash` unique. Two migrations:
  `create_access_tokens` (enum, table, keys) and `add_access_token_audit_events`
  (`ALTER TYPE audit_event_type ADD VALUE` ×2; a value is usable only from the next migration).
  Nothing to backfill. Fake Prisma: a `schema/identity.ts` entry, a `cascade.ts` row.
- **Module** `modules/identity/access-tokens/` (own routes and model, like `password-reset`):
  controller on `account/access-tokens`, dto, swagger, service, repository, types, utils, constants.
  The service: `create`, `list`, `revoke` (own token, `404` otherwise, in `runTransaction` with the
  audit event), `findActive`. Imports `AuditModule`; exports `AccessTokensService`. Registered in
  `IdentityModule`.
- **Secret**: `ACCESS_TOKEN_PREFIX + generateToken()`, hashed with `hashToken`; `prefix` is its
  first 12 characters.
- **`lastUsedAt`**: one `updateMany` where `id` and (`lastUsedAt` is null or older than a minute):
  no race, no read.
- **`findActive`**: one `findFirst` on the hash with `revokedAt: null`, not expired,
  `user.bannedAt: null`.
- **REST rejection**: nothing to build: a JWT verify of `atr_…` fails, `AuthGuard` answers `401`; an
  e2e case pins it.
- **Web**: only the two new audit event types need a line in the web audit maps and both locales
  (typed `Record`s), nothing visible otherwise.

## Forks found

1. A repeated `DELETE` answers `204` (idempotent), not `404`. Recommended; the task only fixes `404`
   for a foreign or unknown id.
2. `expiresAt` is required but nullable, so a client states «no expiry» on purpose.
3. A banned user's token is not found by `findActive`: a ban must not leave a working credential.

## Steps (test first, each with its code)

1. `feat:` shared constants, schemas, types, audit types, their specs; shared build; web audit maps
   - locales.
2. `feat:` model, migrations, fake Prisma entry, repository, service, controller, swagger,
   `API_ROUTES`; e2e specs (create, list, revoke, isolation, `400`s, `401`, REST with `atr_`, audit
   events) and a unit spec of `findActive` (revoked, expired, banned, throttled `lastUsedAt`, and
   the secret never in the list or the database).
3. `docs:` map (`folders`, `models`), a decision record, `ai/rules/security/`, plan/spec READMEs.

## Verification

- `pnpm verify`; migrations on a database with rows and on an empty one, the drift check.
- curl on own ports: create, list, revoke, repeat, foreign token `404`, `400` cases, `401`, REST
  with `atr_`.
- `pnpm --filter @atrium/api test:integration:affected` on the own containers.

## As built

The plan held, with three differences: `scopes` is a `text[]` column (an enum value cannot hold `:`,
and a new scope needs no migration), one migration holds the table and the two audit enum values
(the table does not use them), and the e2e specs call `findActive` through the app. A decision
record `personal-access-tokens` and a line in the security rule hold the lasting parts.
