# User Registration Implementation Plan

**Goal:** MY-405: the first model (`User`) and the open `POST /api/v1/auth/register`.

**Spec:** `ai/superpowers/specs/2026-12-05-user-registration.md`. Decisions: `own-jwt-auth`
(argon2), `zod-schemas-in-shared-package`, `api-layout-after-swoosh`, `no-email-links-instead`.

## Author's answers (2026-12-05, final)

- A taken email is the common `CONFLICT` with `details` naming `email`; no new error code. `details`
  fits the shape of the envelope: `{ field: message }`.
- The name is trimmed, 1 to 100 characters.

## Findings

- `AllExceptionsFilter` sends only `code` and `message` today: the `details` of the envelope are
  documented in `ai/rules/api.md` as `{ field: message }` but never filled, not even for
  `VALIDATION_FAILED`. Task 1 fills them for both, so the web app reads one shape.

## Tasks

Commits on `my-405-user-registration`, each test first and committed with its code.

1. **Field errors in the envelope.** `toErrorDetails` in `common/errors`: a `ZodValidationException`
   becomes `{ path: first message }`, an `HttpException` whose response object has `details` passes
   them on; the filter adds `details` when there are any. Tests: filter unit tests.
2. **Shared schemas.** `users` topic: `userSchema` (id, email, name). `auth` topic:
   `registerRequestSchema`, `registerResponseSchema`, the length constants. Tests: password 7, 8,
   128, 129; email with spaces and capitals; name trim and bounds; the user without the hash.
3. **`argon2`.** Dependency of `apps/api`; its install script allowed in `allowBuilds`.
4. **`User` model and migration** (`users` table), applied to a throwaway database.
5. **`modules/auth`.** `AuthService.register` hashes with argon2 and creates the row; a unique
   violation (Prisma `P2002`, found by `isUniqueConstraintError` in `common/prisma`) is a
   `ConflictException` with `details`, so a race and a repeat answer the same. Controller, DTOs,
   Swagger, module. Tests: service (the hash is stored, never the password; a duplicate is `409`),
   e2e (`201`, `400`, `409`, the OpenAPI document), integration on PostgreSQL (lowercase in the
   database, another case is `409`, two concurrent registrations give one `201` and one `409`). The
   integration job of CI applies the migrations first (`prisma migrate deploy`).
6. **Docs.** `README.md` (endpoint), `ai/map.md` (module, endpoint, shared topics, the Prisma
   schema).

## Verification

The checks of `AGENTS.md` and a curl run against a throwaway PostgreSQL (`201`, a repeat in another
case `409`, a 7-character password `400`, missing fields `400`, the row in the database).
