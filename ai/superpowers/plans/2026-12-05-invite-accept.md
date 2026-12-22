# Invite preview and join

**Goal:** MY-423: look at an invite link by its token and join with it. Behavior: the spec of the
same name.

**Decisions:** none new; the rate limits follow `auth-rate-limits`, the isolation rules
`ai/rules/security.md`.

## Choices made in this plan

- **Invalid link: `404` `NOT_FOUND`.** One status, code and message for an unknown, revoked, expired
  and used-up link, on both routes. `404` is the code the API already uses for "no such record" and
  the one the web app translates; a new code would only repeat it. The token parameter is bounded
  (128) so an absurd string is `400` without a lookup, which leaks nothing about links.
- **Member first.** The accept looks the link up by hash regardless of its state, inserts the
  membership with `createMany({ skipDuplicates })` and, when nothing was inserted, answers the slug
  without spending a use. This also makes the same user accepting twice at once safe (no
  unique-constraint error, one use spent) and lets a person who joined by a one-use link open it
  again.
- **Spending a use in the database.** Inside `$transaction`: insert the membership, then
  `updateMany` with the "active" `where` and `usedCount: { increment: 1 }`. Postgres re-checks the
  condition after the row lock of a concurrent update, so a one-use link yields one winner; zero
  rows throws and rolls the membership back.
- **One "active" condition.** The `where` of the list and the revoke moves to `toActiveInviteWhere`
  in `invites.utils.ts` and the accept reuses it, so what is active is defined once.
- **Public preview, signed-in accept.** The preview is `@Public()`; the accept has no decorator (the
  global guard). Both are `@RateLimit`ed with constants of the module: 30 and 10 per minute.
- **Contract.** `inviteTokenParamsSchema`, `invitePreviewResponseSchema` (`workspaceName`, `role`),
  `acceptInviteResponseSchema` (`workspaceSlug`) in `packages/shared/src/invites`.

## Layout

- `apps/api/src/modules/invites/`: `invite-link.controller.ts` (routes under `invites/:token`),
  `invite-link.service.ts` (preview, accept), the DTOs, Swagger docs and constants added to the
  existing files.
- Tests: the schemas' specs, `tests/e2e/invite-link.e2e.spec.ts` (statuses, the identical invalid
  answers, 401, 429, on a stubbed database), `tests/integration/invite-link.integration.spec.ts`
  (concurrent accepts, a member keeps the role and the count, every invalid state).

## Tasks

1. **Docs.** This plan and the spec (`docs:`).
2. **Contract.** The shared schemas (`feat:`). Test first: their specs.
3. **Routes.** Preview and accept, rate limits, OpenAPI (`feat:`). Test first: e2e and integration.
4. **Docs.** `ai/map.md`, `README.md` (`docs:`).

## Verification

The checks of `AGENTS.md` and `test:integration`. By hand on port 3423, Postgres `atrium-pg-my-423`:
preview of a valid link; unknown, revoked, expired (set in the database) and used-up links give
identical bodies; accept as a new user, as a member (count and role unchanged), twice for a one-use
link, without a token (`401`), a bad token parameter (`400`), the `429` of both routes.
