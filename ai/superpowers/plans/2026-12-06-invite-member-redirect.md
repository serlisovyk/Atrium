# Invite preview for a member

**Goal:** MY-459: the preview of an invite link knows a signed-in member, so the web sends them
straight into the workspace for any link, live or dead, with no card and no extra `accept`.
Behavior: the spec of the same name. Builds on MY-423 (`2026-12-05-invite-accept.md`) and MY-425
(`2026-12-06-web-invite-page.md`).

**Decisions:** none new; `route-guards-in-the-router` shapes the web part.

## Questions and the author's answers

The author chose the recommended option A of both questions.

1. **Shape of the preview answer.**
   - **A (recommended): one shape with an optional field.**
     `{ workspaceName, role, workspaceSlug? }`; `workspaceSlug` is present only for a signed-in
     member of the workspace of the link. For a member the preview ignores whether the link is still
     usable and answers `200` even for an exhausted, expired or revoked link; for anyone else
     nothing changes (`200` without the slug for a live link, `404` for a dead one). Smallest change
     for the web: one more key on a type it already parses.
   - B: a union `{ isMember: true, workspaceSlug } | { isMember: false, workspaceName, role }`.
     Explicit, but the web branches on a discriminant everywhere the card reads `workspaceName` and
     `role`, and the member branch carries no card data it needs.
   - C: a flag `isMember` only; the web then calls accept for the slug. Keeps the extra request this
     issue removes.
2. **How an optional access token is read on a public route.** Nothing exists today: `@Public()`
   skips the guard entirely, and every other route needs a valid token.
   - **A (recommended): `@OptionalAuth()` next to `@Public()`.** The global `AuthGuard` reads a
     second metadata key; on such a route it tries the bearer token and, if it is missing,
     malformed, expired or of a revoked session, leaves `request.user` unset and lets the request
     through, so a broken token behaves exactly like a guest (no `401` on a public page). A valid
     one sets `request.user`; a new `@OptionalUser()` param decorator hands `AuthUser | undefined`
     to the handler. One mechanism that any later "public page that knows the caller" reuses; the
     token check stays in one place.
   - B: read and verify the header inside the invites service. Smaller diff, but duplicates the JWT
     check outside the guard.
   - C: the web sends the token to a separate authenticated endpoint. Two endpoints for one page and
     a second round trip.

## Choices made in this plan (on the recommended options)

- **Security.** `workspaceSlug` is read only after a membership row of this user and the workspace
  of the link is found (the check is by the workspace of the token, never by a slug the caller
  sends). A guest, a user with a broken token and a signed-in non-member get the old answer with no
  slug, and a dead link is still `404` for them: nothing about a workspace leaks through a token
  they do not belong to.
- **One query path.** The service finds the invite by the token hash without the activity filter,
  then: a member gets the answer, a non-member gets it only when `toActiveInviteWhere` holds
  (checked in the same query for a guest, so the guest path stays one query). The membership lookup
  runs only when a user is present.
- **Web.** `redirectInviteMember` asks the preview and redirects by `workspaceSlug`; the accept call
  for a dead link goes away (the preview already answered `200` for a member of it), so the route
  loader has one request and no `404` branch.
- **Out of scope.** The audit calls of MY-436 (`accept` is untouched), `invite-guest-actions`
  (MY-461).

## Layout

- `packages/shared`: `invitePreviewResponseSchema` gets an optional `workspaceSlug`.
- `apps/api/src/modules/auth`: `OPTIONAL_AUTH_KEY`, `@OptionalAuth()`, `@OptionalUser()`, the guard
  branch.
- `apps/api/src/modules/invites`: `InviteLinkController.preview` takes the optional user;
  `InviteLinkService.preview`, the select (slug and workspace id), `toInvitePreview`; OpenAPI
  summary and response description.
- `apps/web/src/features/invites`: `redirectInviteMember`, its stub (`stub-invite-link-api`) and
  specs.
- Docs: `ai/map.md` (one line only if it fits the size limit), this plan and spec with their
  indexes, `ai/rules/security.md` (a public route may read an optional token), the older invite page
  plan and spec (the "known limit" is gone).

## Tasks

Commits on `my-459-invite-member-redirect`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **API.** `@OptionalAuth()`, `@OptionalUser()` and the guard branch, the optional `workspaceSlug`
   of the shared schema, the service, the controller and OpenAPI (`feat:`). One commit, because the
   optional token has no observable effect before the preview uses it. Test first (e2e on the fake
   database and integration on PostgreSQL): a member of a live, an exhausted, an expired and a
   revoked link gets `200` with the slug; a non-member of a live link gets no slug; a non-member of
   a dead link gets `404`; a member of another workspace gets no slug; a guest, a malformed, an
   expired and a wrong-scheme token get the old answer (never `401`); the schema keeps the optional
   field.
3. **Web.** `redirectInviteMember` by the slug, the accept call removed (`feat:`). Test first: a
   member of a live and of a dead link is redirected with one preview request and no accept; a
   non-member and a guest see the page and nothing is accepted; a failed preview lets the page open.
4. **Docs.** `ai/rules/security.md`, `ai/map.md`, the older invite page plan and spec (`docs:`).

## Verification

The checks of `AGENTS.md` plus the integration project on a throwaway Postgres, and curl to the
preview as a guest, a member of a live and of an exhausted link, a non-member and with a broken
token. The controller checks the page in a browser.
