# Personal access tokens for AI clients

Date: 2026-12-21 · Status: accepted

## Context

The login is a short JWT and a refresh cookie: an AI client (Claude Desktop, Cursor) cannot hold it.
It needs a long-lived credential the user puts into a config and decides the reach of.

## Decision

- A user creates personal tokens `atr_…` with scopes: a `read` and a `write` value for account,
  workspaces, members, projects (statuses included) and tasks. No own OAuth server.
- A token is random, stored only as a SHA-256 hash with a short prefix for the list, shown once on
  creation. `expiresAt` is a date or none. A token never gives more than its user: the role in a
  workspace is checked as in REST, the scopes only narrow it.
- A token works on the MCP endpoint only. `AuthGuard` still waits for a JWT, so REST answers `401`
  to `Bearer atr_…`; the routes of the tokens themselves need a login session, so a token cannot
  mint another.
- A token lives until it is revoked or expires: a password change, a reset and `logout-all` end
  sessions, not tokens. Revoking is the user's own act and is audited, like the creation. A banned
  user's token stops working, a deleted user's token is deleted.
- `lastUsedAt` moves at most once a minute, in one conditional update.

## Consequences

- A leaked token is closed by revoking it in the list; changing the password does not.
- Every use is one indexed read on the hash plus a write once a minute at most.
- Rejected: revoking tokens with the sessions (an AI client config would break at every password
  change, and a leak is answered by revoking); accepting the token on REST (a second credential on
  every route and every guard); one scope per resource without the read/write split (no read-only
  token).
