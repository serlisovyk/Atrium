# The server admins are set by an env variable

Date: 2026-12-19 · Status: accepted

The one-admin decision of 2026-12-04 is replaced: the list and the ban of an admin are new.

## Context

Without email, someone must reset a forgotten password and block an abusive account. That is a
server-wide power, above any workspace, and a workspace owner or admin must never have it: passwords
and blocking of accounts belong to the people who run the server. The server panel is not meant for
one person, so two or three admins must be possible.

## Decision

- A server admin is an account whose email is in the env variable `ADMIN_EMAILS`: emails separated
  by a comma, no spaces around them, lower case. An empty value means there is no server admin; an
  invalid email in the list stops the start and names the variable.
- There is no role table and no flag on the user: the check compares the account's email with the
  list. The list is read in one provider, `ServerAdminsService` of `identity/users` (not in the
  `admin` group: identity would import admin, which already imports identity); auth, the admin guard
  and the admin accounts service ask it.
- The admin area is about accounts only: a list with search, creating a reset link, block and
  unblock. It shows no workspace data. An admin cannot ban themself (`CANNOT_BAN_SELF`) or another
  admin of the list (`CANNOT_BAN_SERVER_ADMIN`, `403`).
- A reset link for any account of the list is refused (`CANNOT_RESET_ADMIN_LINK`); the console
  script `admin:reset-link <email>` is the only way to make one, and the email must be in the list.

## Consequences

- Who the admins are stays in the deployment config, not in the data: changing it is a restart, and
  no request can grant it. To ban an admin the email leaves the list first.
- Registration is open and the email is unique, so whoever registers a listed email first becomes
  that admin: the deployment registers those accounts before the server is announced.
- A workspace admin has no path to an account's password or state, and an admin has none to
  another's.
- Rejected: the first registered user becomes the admin (an accident of timing that hands the power
  to a stranger on a fresh database); a role column (one more thing to protect and to migrate for
  two or three accounts); a list read in each service (three copies to keep equal).
