# The access token carries the session id

Date: 2026-12-05 · Status: accepted (not implemented)

## Context

"Change password" closes every session except the caller's, so the route must know which session the
request belongs to. The access token held only `sub`, and the refresh cookie has the path
`/api/v1/auth` (`auth-tokens`), so the browser never sends it to `/api/v1/account/*`.

## Decision

- The access token has a `sid` claim: the `sessionId` of the refresh-token chain it was issued for.
  Login, registration and refresh sign it; the guard puts it on the request user. The guard still
  never reads the database.
- The account routes live under `/api/v1/account` and use `sid` to keep the caller's own session.

## Consequences

- A token issued before the claim existed has no `sid` and is refused as `401`; the web app refreshes.
- A token of a session closed meanwhile still passes until its 15 minutes end, like any access token.
- The session list of the account page (MY-430) marks the current session by the same `sid`.
- Rejected: widening the cookie path to `/api/v1` (reverses `auth-tokens` and sends the refresh token
  to every route); putting the account routes under `/auth` (the cookie would reach them, but it
  splits the account routes in two places).
