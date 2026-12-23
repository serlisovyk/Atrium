# A deleted account removes the row of the user

Date: 2026-12-23 · Status: accepted

## Context

A person must be able to delete their account. Their work is part of the workspaces of others, and
comments, history, time entries, links, attachments and audit events keep person ids without a
foreign key; every read already answers `null` for a person that is gone.

## Decision

- The row of the user is deleted, not anonymised. What is personal (email, name, password, avatar,
  sessions, tokens, notifications, saved items) goes with it; the work stays with an id that names
  nobody. `Task.creatorId` became nullable with `SetNull`.
- The owner of a workspace with other members transfers or deletes it first; a workspace of one is
  deleted with the account. A server admin is removed from `ADMIN_EMAILS` first.
- No export of data and no restore.
- The guard still reads no database: the ids of deleted users are kept in Redis for the lifetime of
  an access token, and it fails open like the rate limits.

## Consequences

- The email can register again; the new account has a new id and gets nothing of the old one.
- With Redis down, an access token issued before the deletion works for up to 15 minutes where no
  handler reads the user.
- Rejected: an anonymised row (every list of people would have to skip it, and the email must be
  freed anyway); a database read in the guard (`auth-tokens`).
