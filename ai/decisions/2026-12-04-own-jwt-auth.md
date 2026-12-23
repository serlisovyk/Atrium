# Our own JWT auth

Date: 2026-12-04 · Status: partly superseded by 2026-12-23-passport-strategies.md and
2026-12-23-oauth-providers.md

## Context

Every workspace, task, document and message belongs to users with roles, and the thesis guidelines
have a section on information security. Auth could come from a hosted service or be built in the
API.

## Decision

- Auth is built in `apps/api`: email and password, passwords hashed with argon2.
- A short-lived access token, kept in the web app's memory only.
- A long-lived refresh token in an `httpOnly` cookie, stored only as a hash, rotated on every
  refresh, with reuse detection.
- Access is checked on every API request, on joining a WebSocket room and on opening a document in
  the collaboration server.
- A record of another user or workspace answers `404`, never `403` (`ai/rules/security/`).

## Consequences

- The auth flow is fully visible and tested in the repo, and can be described in the thesis; its
  details (lifetimes, cookie attributes, CSRF protection) get their own record when the auth task
  builds it.
- Workspace roles (owner, admin, member, guest), rate limiting on auth endpoints and an audit log
  are the design spec's working shape, confirmed by the plan that builds them.
- No OAuth or SSO providers until their phase (`ai/rules/scope.md`). OAuth: replaced by
  `oauth-providers`; SSO stays out.
- Rejected: a backend as a service or an auth service (fast, but it removes exactly what the project
  should show).
