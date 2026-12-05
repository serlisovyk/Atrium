# Login and Access Token Implementation Plan

**Goal:** MY-406: log in with email and password, get a 15-minute access token, and a guard that
tells the API who is calling.

**Spec:** `ai/superpowers/specs/2026-12-05-login-access-token.md`. Decisions: `own-jwt-auth`,
`zod-schemas-in-shared-package`, `api-layout-after-swoosh`.

## Author's decisions (final)

- The guard is global (`APP_GUARD`); an open route is marked `@Public()`. Secure by default.
- The JWT library is wrapped in `common/jwt` (`JwtModule` over `NestJwtModule`, `getJwtConfig`, the
  lifetime `ACCESS_TOKEN_TTL = '15m'`), like `ConfigModule`. The guard, `Public` and `CurrentUser`
  live in `modules/auth` with the rest of the feature; `AuthModule` registers the guard as
  `APP_GUARD`, and `SystemController` imports `Public` from `@modules/auth`.
- The API tests are in `apps/api/tests/` by kind: the guard and the service are covered through
  HTTP in e2e, the database cases in integration.
- The record on token lifetimes, cookies and CSRF is written once, in MY-407. This task fixes only
  the 15-minute lifetime, here and in the spec.

## Findings

- The error filter derives the code from the status alone, and `401` is already `UNAUTHORIZED`: a
  second `401` code (`INVALID_CREDENTIALS`) needs an exception that names its code. Task 3 adds it.
- Every test that assembles `AppModule` and CI need `JWT_ACCESS_SECRET`: the e2e tests stub it next
  to `DATABASE_URL`, CI sets it in the integration job.

## Tasks

Commits on `my-406-login-access-token`, each test first and committed with its code.

1. **`@nestjs/jwt`.** The dependency of `apps/api` (`build:`).
2. **Shared schemas.** `emailSchema` in `users`, reused by `registerRequestSchema`;
   `loginRequestSchema` (non-empty password up to the registration maximum, no minimum),
   `loginResponseSchema` `{ accessToken, user }`, `meResponseSchema` `{ user }`. Tests: the
   normalization, the password bounds, the hash left out of the user.
3. **Own error codes.** `ERROR_CODE.INVALID_CREDENTIALS`; `AllExceptionsFilter` prefers the `code`
   of an exception's response object when it is a known code. Tests: `toExceptionCode` unit tests and
   the filter through HTTP in e2e.
4. **`JWT_ACCESS_SECRET`.** A key of the flat env schema, `min(32)`, read as
   `auth.jwtAccessSecret`; `.env.sample`, the test stubs and CI. Tests: `validateEnv`.
5. **Login.** `common/jwt`: `JwtModule` registers `NestJwtModule` with `getJwtConfig` (secret from
   `getEnv`, `ACCESS_TOKEN_TTL`, `JWT_ALGORITHM`). `AuthService.login` verifies the password, an
   unknown email against a dummy hash computed once at construction, and throws one
   `UnauthorizedException` with `INVALID_CREDENTIALS` for both. Controller, DTOs, Swagger. Tests
   (e2e): one response for both failures, the dummy hash is verified, the token carries `sub` and
   lives 15 minutes, `200`, `400` with details, the OpenAPI document.
6. **Guard and `/me`.** `AuthGuard` checks the Bearer token and puts `{ id }` on the request;
   `AuthModule` provides it as `APP_GUARD`; `Public` and `CurrentUser`. `GET /auth/me`; `Public` on
   the system, register and login routes; the bearer scheme in the OpenAPI document. Tests (e2e): no header, other scheme, malformed, expired, wrong
   secret, other algorithm, valid token, a deleted user, public routes open; integration: the same
   on PostgreSQL.
7. **Docs.** `README.md` (features, env, endpoints, error codes), `ai/map.md` (endpoints, env
   variable, folders, trimmed to stay within its limit), `ai/rules/architecture.md` (`common/jwt`,
   the module import rule), `ai/rules/api.md` (own codes) and `ai/rules/security.md` (the guard).

## Verification

The checks of `AGENTS.md` and a curl run against a throwaway PostgreSQL: register, login (`200`,
wrong password and unknown email `401` with equal bodies, an invalid body `400`), `/me` with the
token `200`, without a token, with a garbage token and with an expired token `401`, health and
register still open. The API log holds no token.
