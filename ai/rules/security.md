# Security Rules

What every change keeps safe: the data of a user and of a workspace, the secrets and the logs. Why
the auth works as it does: decisions `own-jwt-auth` and `auth-tokens`. The real-time gateway is decision `socket-io-with-redis-adapter`.

## Isolation

- Every query on user or workspace data is filtered by the user and the workspace of the auth
  context, never by an id taken on trust from the path, the query or the body.
- A record of another user or another workspace is answered as `404`, the same as a missing one,
  never `403`: the API does not reveal that it exists.
- An update or a delete filters by the record id **and** its owner or workspace in the same
  statement; it never loads by id first and checks the owner afterwards.
- Access is checked in three places: on every API request, on joining a WebSocket room and on
  opening a document in the collaboration server, each through `WorkspaceAccessService` and
  `ProjectAccessService`: the membership of a user and the visibility of a project are read nowhere else, and a
  new module asks them instead of copying the condition.
- The auth guard is global: every route needs a valid access token unless it is marked `@Public()`.
  A public route is public on purpose, and says so in its OpenAPI summary. A public route that
  may know the caller is also `@OptionalAuth()`: a valid token fills `@OptionalUser()`, a missing or
  invalid one is a guest, never `401`, and data of a workspace goes only to its members.
- The personal planner belongs to its user: no other member of a workspace reads it _(proposed)_.
- Every module with user or workspace data has a test where a second user gets `404` on the first
  user's records (`ai/rules/testing.md`).

## Real-time

- The handshake checks the access token like the guard does, then the database: the session is open and the
  account is not banned. Every refusal is the same `UNAUTHORIZED`, never a reason.
- A room is joined only by a client's event, and the access is read from the database each time with the
  API's own rules: `isFullMember` for a workspace room, `canSee` for a project room, so a
  guest gets only their projects and never a workspace room. A refusal is `{ ok: false }`, the same for an
  unknown id, a stranger's id and a malformed payload. A room name is built from the checked id, never from the client's text.
- A change that takes an access away (a removed or demoted member, a guest removed from a project, a deleted
  project or workspace) calls `revokeWorkspaceAccess` or `revokeProjectAccess` of `RealtimeService` after it is
  saved: the sockets of that user leave the rooms they lost, then `access:revoked` reaches their personal room.
  A change that widens access revokes nothing.
- A change that ends sessions (a ban, log out everywhere, a password change or reset) calls `disconnectUser` of
  `RealtimeService` after it is saved, so a closed session leaves no open socket; a socket also ends when its access
  token expires.
- A service sends only through `RealtimeService`, after the change is saved, and puts nothing in an event that
  the readers of that room cannot read from the API.

## Workspace routes

- A route under `workspaces/:slug` (every later module's too) uses `@WorkspaceMember(...roles)` of
  `modules/workspaces/access`: one decorator for the guard and the roles. The guard validates `:slug` with
  `workspaceParamsSchema`, finds the membership of the auth user in that workspace through
  `WorkspaceAccessService` in one query and puts the workspace and the role on the request; the handler
  reads them with `@CurrentWorkspace()` and scopes its queries by that workspace id, never by the slug or
  an id from the client. A route with it but without `:slug` answers `404`.
- No workspace, a malformed slug and no membership are the same `404`. A member whose role is not allowed
  is `403` `FORBIDDEN`: they can see the workspace, so it reveals nothing (the audit log is the exception, below).
- The roles passed to `@WorkspaceMember` are the ones the route allows (`WORKSPACE_EDITOR_ROLES` is owner
  and admin); `@WorkspaceMember()` without roles allows every role. There is no role order.

## Invite links

- The token is looked up by its hash. An unknown, revoked, expired and used-up link get the same `404` on the preview
  and the join, and the preview shows only the workspace name and the role. A use is spent by a conditional
  update inside the transaction that adds the member, so a one-use link admits one person.

## Server admin

- The server admin is the account whose email is `ADMIN_EMAIL`; empty means none (decision
  `server-admin-by-env`). A route under `/admin` uses `@ServerAdmin()` of `modules/identity/admin`: a caller who is
  not the admin, with no admin configured too, gets `404`, so the area does not announce itself.
- The admin area handles accounts only: no workspace, task or document data reaches it, and it has no
  path into one. The admin cannot ban themself, and no reset link is made for the admin's account
  (`403`): the console script `admin:reset-link` is the way back in, with no endpoint.
- A login is limited per email as well as per address (`FailureLimiter`: failed attempts only, the same
  limit for an unknown email), so one account cannot be guessed from many addresses.
- The audit log (decision `audit-log-append-only-trigger`) is append-only: a database trigger rejects
  `UPDATE` and `DELETE` of its rows, so a change to them needs a migration, and a test never deletes
  events. An account action and its event are written in one transaction through `AuditService.record`,
  which takes ids, a type, a ban reason and `details`, never a password, a token or a link. Only the server
  admin reads the account events (`GET /admin/audit`); workspace events never reach the admin area.
- The log of a workspace (`GET /workspaces/:slug/audit`) is read by owner and admin only, and a member or a
  guest gets the stranger's `404`, not `403`: the log is not announced to people who cannot read it. Its
  events are written the same way and take names, slugs, roles and ids in `details`, never a token or a link.
- A banned account (decision `ban-fields-on-user`) cannot log in or refresh; a lookup that serves the
  caller (`findPublicById`) treats it as missing, so a new route that reads the user does too.

## Roles

- A workspace has four roles: owner, admin, member, guest. A guest sees only the projects they were
  added to (`project_guests`): the list and the open filter by it in the one `where` of
  `ProjectAccessService`, and any other project is the same `404` as a missing one. Only a guest can be added;
  a promotion, leaving and removal delete the rows, a demotion starts with none.
- Who may change or remove whom is one pure function (`canChangeRole`, `canRemove` of `modules/workspaces/members`, over `MANAGEABLE_ROLES` of `@atrium/shared`, which invite links use too): nobody touches the
  owner or an equal role, nobody is given `owner`, so a workspace always has exactly one owner.
- A role is read from the membership of the auth context on the server; the web app hides what a
  role cannot do, but the API is what enforces it.
- The detailed access model for documents and chat channels is decided with their phases; do not
  invent it ahead of the plan.

## Auth

- Passwords are hashed with argon2; no crypto of our own.
- The access token is short-lived and kept in the web app's memory, never in `localStorage`. The
  refresh token lives in an `httpOnly`, `SameSite=Strict` cookie scoped to the auth routes and is
  stored only as a hash, with rotation and reuse detection (decision `auth-tokens`).
- Login answers the same `401` for an unknown email, a banned account and a wrong password, and spends the same time
  (a dummy hash is verified); the guard answers the same `401` for every bad token.
- A password reset link is a random token stored only as a hash, valid 24 hours and once (decision
  `no-email-links-instead`): the use is marked by a conditional update in the transaction that changes
  the password and closes every session; an unknown, expired and used link get the same `404`; the token
  is returned once, when the admin makes the link, and never logged or put in an error.
- A password change checks the current password and closes every other session; the access token
  names its session (`sid`, decision `access-token-session-id`).
- Registration, login, refresh, the password change and the invite preview and join are rate limited per client
  address, so a password or an invite token cannot be guessed and accounts cannot be mass-created without limit (decision `auth-rate-limits`,
  `ai/rules/api.md`).

## Secrets

- Secrets come from env variables through `config/` only. They are never committed, hard-coded,
  returned in a response or written to a log; `.env.sample` names the key and describes it, without
  a real value.
- Nothing secret is built into the web bundle: whatever the browser receives is public.
- Tests use their own throwaway values, never a real secret.

## Logs

- Never log a password, a token, a cookie, the `Authorization` header or the body of an auth request.
- A `500` is logged with its stack on the server; the client gets only the error envelope
  (`ai/rules/api.md`).

## Input and origin

- Input is bounded by its schema (lengths, ranges, page limits), so one request cannot ask for
  unbounded work.
- The browser talks to its own origin: the dev server proxies `/api`. If cross-origin access is ever
  needed, CORS allows only the origins from env, never `*`.

## Proposed, not built

Scheduled `pg_dump` backups are proposed in the design spec. A line marked _(proposed)_ above has the
same standing: the plan of the phase that builds it confirms it with the author first.
