# A ban is two fields of the user

Date: 2026-12-05 · Status: accepted

## Context

Without email only the server admin can stop an abusive account (`server-admins-by-env`). A ban has
to say that the account is blocked, since when and why, and the login, the refresh and `me` must
check it on every call.

## Decision

- `User` has `bannedAt` (`null` for an account that is not banned) and `banReason`. The pair is the
  whole state: no `Ban` model, no boolean.
- Banning stores both and deletes every session of the account in one transaction; unbanning clears
  both. Banning again replaces the reason and the time.
- Who banned an account and when, over its whole life, is written to the audit log (MY-435), not
  kept on the user.
- A banned account is refused where the user is read again: login answers like a wrong password,
  refresh and `me` answer `401`. An access token already issued works until it expires.

## Consequences

- One column read on the login row and one `bannedAt: null` filter on the public user lookup: no
  join.
- A second ban overwrites the first reason; the audit log is the history.
- Rejected: a `Ban` model (a join and a history that the audit log is meant to keep, for one active
  ban per account); a boolean without a reason (the admin could not tell later why, and the reason
  is shown in the list).
