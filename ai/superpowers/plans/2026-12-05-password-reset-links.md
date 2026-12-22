# Password reset links

**Goal:** MY-432: the server admin makes a reset link for an account; whoever holds it sets a new
password once. Behavior: the spec of the same name.

**Decisions:** none new; `no-email-links-instead` and `server-admin-by-env` apply, and the token is
stored as a hash like the invite links (`2026-12-05-invite-links.md`).

## Choices made in this plan

- **Module.** A new `modules/password-reset` with `PasswordResetService` and a public controller on
  `password-reset/:token`; `modules/admin` imports its module and exposes `POST :id/reset-link`,
  behind the `@ServerAdmin()` it already has. Admin stays about accounts: it only asks the service
  for a link.
- **Model.** `PasswordResetLink`: `tokenHash` (unique), `userId` (deleted with the account),
  `expiresAt` (24 hours), `usedAt`, `createdAt`. No revoke column: a new link deletes the account's
  older unused ones.
- **Token.** `generateToken` and `hashToken` of `shared/utils`; the token is in the create answer
  only.
- **Single use.** The reset runs in one transaction: a conditional `updateMany` on the hash,
  `usedAt` null and `expiresAt` in the future sets `usedAt`; zero rows is the one invalid answer.
  Only the request that flips `usedAt` goes on to change the password and close every session
  (`SessionsService.closeAll`).
- **Hash first.** The new password is hashed with argon2 before the link is looked at, so a valid
  and an invalid link take the same time.
- **Contract.** `packages/shared/src/password-reset/`: the request (`password`, the existing
  `passwordSchema`, 8 to 128), the link answer and the status answer.
- **Rate limit.** `PASSWORD_RESET_RATE_LIMIT` on both public routes (`RateLimit`, per address).

## Layout

- `packages/shared/src/password-reset/`: `resetPasswordRequestSchema`,
  `passwordResetLinkResponseSchema`, `passwordResetStatusResponseSchema`.
- `apps/api/src/modules/password-reset/`: controller, service, module, dto, swagger, utils,
  constants; `prisma/models/password-reset-link.prisma` and its migration.
- Tests: `tests/unit/password-reset.utils.spec.ts`, `tests/e2e/password-reset.e2e.spec.ts`
  (statuses, the identical invalid answer, rate limit, on a stubbed database),
  `tests/integration/password-reset.integration.spec.ts` (hash stored, single use under concurrency,
  expiry, sessions closed, older links dropped).

## Tasks

Commits on `my-432-password-reset-links`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Contract.** The shared schemas (`feat:`). Test first: the schemas.
3. **Reset links.** The model and migration, the module, the three routes, OpenAPI (`feat:`). Test
   first: unit, e2e and integration.
4. **Docs.** `ai/map.md`, `ai/rules/security.md`, `README.md` (`docs:`).

## Verification

The checks of `AGENTS.md` and `test:integration`. By hand on port 3432, Postgres `atrium-pg-my-432`:
an admin and a user; the link made and shown once, a second link killing the first, a missing user,
a non-admin, the status, a short password, the reset, the same link again, an expired link (set in
the database), an unknown token, the old password and the old session refused, the new password
accepted.
