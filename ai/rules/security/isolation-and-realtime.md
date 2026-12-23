# Security: isolation, real-time and workspace routes

## Isolation

- Every query on user or workspace data is filtered by the user and the workspace of the auth
  context, never by an id taken on trust from the path, the query or the body.
- A record of another user or another workspace is answered as `404`, the same as a missing one,
  never `403`: the API does not reveal that it exists.
- An update or a delete filters by the record id **and** its owner or workspace in the same
  statement; it never loads by id first and checks the owner afterwards.
- Access is checked in three places: on every API request, on joining a WebSocket room and on
  opening a document in the collaboration server, each through `WorkspaceAccessService` and
  `ProjectAccessService`: the membership of a user and the visibility of a project are read nowhere
  else, and a new module asks them instead of copying the condition.
- The auth guard (`JwtAuthGuard`) is global: every route needs a valid access token unless it is
  marked `@Public()`. A public route is public on purpose, and says so in its OpenAPI summary. A
  public route that may know the caller is also `@OptionalAuth()`: a valid token fills
  `@OptionalUser()`, a missing or invalid one is a guest, never `401`, and data of a workspace goes
  only to its members.
- The personal planner belongs to its user: no other member of a workspace reads it _(proposed)_.
- Every module with user or workspace data has a test where a second user gets `404` on the first
  user's records (`ai/rules/testing/`).

## Real-time

- The handshake checks the access token like the guard does, then the database: the session is open
  and the account is not banned. Every refusal is the same `UNAUTHORIZED`, never a reason.
- A room is joined only by a client's event, and the access is read from the database each time with
  the API's own rules: `isFullMember` for a workspace room, `canSee` for a project room, so a guest
  gets only their projects and never a workspace room. A join has no reply: a refusal is silent, the
  same for an unknown id, a stranger's id and a malformed payload. A room name is built from the
  checked id, never from the client's text.
- A change that takes an access away (a removed or demoted member, a guest removed from a project, a
  deleted project or workspace) awaits an event (`emitAsync`) after it is saved, and its listener
  calls `revokeWorkspaceAccess` or `revokeProjectAccess` of `RealtimeService`: the sockets of that
  user leave the rooms they lost, then `access:revoked` reaches their personal room. A change that
  widens access revokes nothing.
- A change that ends sessions (a ban, log out everywhere, a password change or reset) awaits
  `session.ended` (`emitAsync`) after it is saved, and its listener calls `disconnectUser` of
  `RealtimeService`, so a closed session leaves no open socket; a socket also ends when its access
  token expires.
- A listener sends only through the typed senders of `RealtimeService` (`toUser`,
  `publishToWorkspace`, `publishToProject`), after the change is saved, and puts nothing in an event
  that the readers of that room cannot read from the API. An event that no tab caused, as a stop by
  the server, passes `null` as its `originId`.

## Workspace routes

- A route under `workspaces/:slug` (every later module's too) uses `@WorkspaceMember(...roles)` of
  `modules/workspaces/access`: one decorator for the guard and the roles. The guard validates
  `:slug` with `workspaceParamsSchema`, finds the membership of the auth user in that workspace
  through `WorkspaceAccessService` in one query and puts the workspace and the role on the request;
  the handler reads them with `@CurrentWorkspace()` and scopes its queries by that workspace id,
  never by the slug or an id from the client. A route with it but without `:slug` answers `404`.
- No workspace, a malformed slug and no membership are the same `404`. A member whose role is not
  allowed is `403` `FORBIDDEN`: they can see the workspace, so it reveals nothing (the audit log is
  the exception, below).
- The roles passed to `@WorkspaceMember` are the ones the route allows (`WORKSPACE_EDITOR_ROLES` is
  owner and admin); `@WorkspaceMember()` without roles allows every role. There is no role order.
