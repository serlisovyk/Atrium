# Reset token parameter

**Goal:** MY-463: the token in the path of `GET` and `POST /api/v1/password-reset/:token` is checked
by a zod schema with a maximum length, like the invite token, so an absurd string is refused before
it is hashed and looked up. Behavior: the "The invalid link" section of the spec
`2026-12-05-password-reset-links.md`. The routes are MY-432 (`2026-12-05-password-reset-links.md`);
the pattern is MY-423 (`2026-12-05-invite-accept.md`).

**Decisions:** none new; `ai/rules/api.md` (validation in `packages/shared`) applies.

## Choices made in this plan

- **Answer to a too long token: `400` `VALIDATION_FAILED`, as the invites do.** The invite routes
  already answer a token over the limit this way while keeping one `404` for every dead link. The
  rule "one answer for any invalid link" is about links that look valid: unknown, expired, used. A
  string longer than any token the server issues is a malformed parameter that no link can match, so
  `400` tells a client nothing about the existence of links, and the rule of the password-reset
  routes stays whole. The same `400` also covers the empty token (unreachable by routing, but the
  schema states it).
- **Limit `128`, like the invites.** `generateToken()` is the same function for both (32 random
  bytes, 43 characters of base64url); `128` leaves room and is already the figure of the invite
  contract. A separate constant, `PASSWORD_RESET_TOKEN_MAX_LENGTH`, because the two tokens are
  different contracts that may diverge; sharing one constant would couple them.
- **Order.** Nest validates the `@Param()` DTO before the handler, so the over-long token never
  reaches the service: no hash, no query.
- **Web untouched.** The invite page does not validate the token before calling the API, so the
  reset page does not either; an over-long token gets the `400`, which the reset page already treats
  as an error state.

## Layout

- `packages/shared/src/password-reset`: `constants/` (`PASSWORD_RESET_TOKEN_MAX_LENGTH`),
  `passwordResetTokenParamsSchema` in the existing schemas file, exports through the barrels and the
  package index.
- `apps/api/src/modules/password-reset`: `PasswordResetTokenParamsDto`, both handlers take
  `@Param() { token }`, `400` documented in the OpenAPI of both routes.
- Tests: the schema spec, `tests/e2e/password-reset.e2e.spec.ts` (`400` on both routes, the database
  is not asked, a token of the longest length is still `404`).
- Docs: the spec's "The invalid link" section, `ai/map.md` only if it fits (the row already lists
  `400`).

## Tasks

1. **Docs.** This plan and the spec change (`docs:`).
2. **Contract and routes.** Shared schema and constant, DTO, controller, OpenAPI (`feat:`). One
   commit: the schema has no effect before the routes use it. Test first: the schema spec and the
   e2e cases.

## Verification

The checks of `AGENTS.md` and `test:integration`. By hand on port 3463, Postgres `atrium-pg-my-463`:
a real token, an unknown token and a 129-character token on both routes.
