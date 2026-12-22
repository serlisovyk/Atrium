# Security: invite links, server admin and roles

## Invite links

- The token is looked up by its hash. An unknown, revoked, expired and used-up link get the same
  `404` on the preview and the join, and the preview shows only the workspace name and the role. A
  use is spent by a conditional update inside the transaction that adds the member, so a one-use
  link admits one person.

## Server admin

- A server admin is an account whose email is in `ADMIN_EMAILS`, a comma-separated list; empty means
  none (decision `server-admins-by-env`). The list is read only by `ServerAdminsService` of
  `identity/users`. A route under `/admin` uses `@ServerAdmin()` of `modules/admin` (the accounts in
  `admin/accounts`, the jobs in `admin/jobs`): a caller who is not an admin, with no admin
  configured too, gets `404`, so the area does not announce itself.
- The admin area handles accounts only: no workspace, task or document data reaches it, and it has
  no path into one. An admin cannot ban themself (`400`) or another admin of the list (`403`), and
  no reset link is made for an account of the list (`403`): the console script
  `admin:reset-link <email>` is the way back in, with no endpoint.
- A login is limited per email as well as per address (`FailureLimiter`: failed attempts only, the
  same limit for an unknown email), so one account cannot be guessed from many addresses.
- The audit log (decision `audit-log-append-only-trigger`) is append-only: a database trigger
  rejects `UPDATE` and `DELETE` of its rows, so a change to them needs a migration, and a test never
  deletes events. An account action and its event are written in one transaction through
  `AuditService.record`, which takes ids, a type, a ban reason and `details`, never a password, a
  token or a link. Only the server admin reads the account events (`GET /admin/audit`); workspace
  events never reach the admin area. A manual run of a background job (`POST /admin/jobs/:name/run`)
  is recorded the same way, with the queue and the job name in `details`.
- The log of a workspace (`GET /workspaces/:slug/audit`) is read by owner and admin only, and a
  member or a guest gets the stranger's `404`, not `403`: the log is not announced to people who
  cannot read it. Its events are written the same way and take names, slugs, roles and ids in
  `details`, never a token or a link.
- A banned account (decision `ban-fields-on-user`) cannot log in or refresh; a lookup that serves
  the caller (`findPublicById`) treats it as missing, so a new route that reads the user does too.

## Roles

- A workspace has four roles: owner, admin, member, guest. A guest sees only the projects they were
  added to (`project_guests`): the list and the open filter by it in the one `where` of
  `ProjectAccessService`, and any other project is the same `404` as a missing one. Only a guest can
  be added; a promotion, leaving and removal delete the rows, a demotion starts with none.
- Who may change or remove whom is one pure function (`canChangeRole`, `canRemove` of
  `modules/workspaces/members`, over `MANAGEABLE_ROLES` of `@atrium/shared`, which invite links use
  too): nobody touches the owner or an equal role, nobody is given `owner`, so a workspace always
  has exactly one owner.
- A role is read from the membership of the auth context on the server; the web app hides what a
  role cannot do, but the API is what enforces it.
- The detailed access model for documents is decided with their phase; do not invent it ahead of the
  plan.
