# The server admin is set by an env variable

Date: 2026-12-04 · Status: accepted (not implemented)

## Context

Without email, someone must reset a forgotten password and block an abusive account. That is a
server-wide power, above any workspace, and a workspace owner or admin must never have it:
passwords and blocking of accounts belong to the person who runs the server.

## Decision

- The server admin is the account whose email equals the env variable `ADMIN_EMAIL`. An empty value
  means there is no server admin.
- There is no role table and no flag on the user: the check compares the account's email with the
  variable.
- The admin area is about accounts only: a list with search, creating a reset link, block and
  unblock. It shows no workspace data, and the admin cannot block themself.

## Consequences

- Who the admin is stays in the deployment config, not in the data: changing it is a restart, and no
  request can grant it.
- Registration is open and the email is unique, so whoever registers `ADMIN_EMAIL` first becomes the
  admin: the deployment registers that account before the server is announced.
- A workspace admin has no path to an account's password or state.
- Rejected: the first registered user becomes the admin (an accident of timing that hands the power
  to a stranger on a fresh database); a role column (one more thing to protect and to migrate for a
  single account).
