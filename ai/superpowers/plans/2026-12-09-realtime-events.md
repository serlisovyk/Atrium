# Real-time events

**Goal:** MY-508: projects, statuses and tasks send an event to their room after every saved change,
and a removed person leaves the rooms they lost. Behavior is in
`../specs/2026-12-09-realtime-events.md`.

**Decisions:** `socket-io-with-redis-adapter` (services send through `RealtimeService` after
saving), `own-fractional-ranks` (ranks stay on the server), `task-history-apart-from-audit`.

## Author's answers (2026-12-09)

All recommendations below were accepted, with one change in point 4: no `parents` field; a parent
whose `subtaskProgress` changed gets its own `task:updated` event with the parent entity.
`project:resync` covers the other bulk changes.

## Decided points (options as discussed)

1. **What an event carries.**
   - A. The whole entity (`project`, `status`, `task` as the REST API returns them), plus the
     neighbours for a move and the ids for a delete. The service already built the entity for its
     response, so it costs no extra query, and the client patches its cache without a request.
     _Recommended._
   - B. Only ids and `updatedAt`: the client refetches what changed. Smaller, but every event costs
     each tab a request, and `Status` has no `updatedAt` at all.
   - C. The entity for a create and an update, ids for the rest: a delete and a move carry less, but
     a move then cannot place the card without a refetch.
2. **The tab-id header.**
   - A. `X-Tab-Id`, a UUID the tab generates once per page load (`crypto.randomUUID()`), validated
     as a UUID, anything else is ignored. _Recommended._
   - B. The Socket.IO socket id (`X-Socket-Id`). Unknown until the socket connects, changes at every
     reconnect, and a tab without a socket has none.
3. **How the id reaches the services.**
   - A. A small `AsyncLocalStorage` context set by a middleware (`common/request-context`):
     `RealtimeService` reads the tab id itself, no service method grows a parameter. _Recommended._
   - B. A `@TabId()` param decorator passed through every controller and service method (about
     fifteen). Explicit, noisier.
4. **Changes that touch many tasks, and derived fields.** Moving a column's tasks when a status is
   deleted, a status category change (it sets or clears `closedAt`), a removed member's or guest's
   tasks losing their assignee, and the parent's `subtaskProgress`.
   - A. `project:resync { projectId }` for the first three (the web refetches the board), and a
     separate `task:updated` of the parent for the last (the author's change: no `parents` field);
     `clearAssignee` returns the project ids it touched. _Recommended._
   - B. Nothing now: the web refetches on every focus or reconnect. Simplest, but the board is stale
     between.
5. **Guests and project events.**
   - A. Workspace room only, as the issue says; a guest sees a rename or an archive on the next
     load, and a write into an archived project is `409` `PROJECT_ARCHIVED` meanwhile.
     _Recommended._
   - B. Also the project room for `updated`, `archived`, `restored`, `deleted` (`io.to(a).to(b)`
     sends once to a socket in both). Needs a second room argument in `RealtimeService`.
6. **`access:revoked` shape.** `{ workspaceId, projectId | null }` to `user:<id>`; for a deleted
   project or workspace the user list is read in the deleting transaction. The sockets of a user on
   every instance are found by their personal room: `io.in(user room).socketsLeave([...])` goes
   through the Redis adapter. _Recommended; the alternative is one event per room left, which says
   more than the client needs._
7. **A failed send.** `RealtimeService` catches and logs it; the saved change is never turned into a
   `500`. _Recommended._ No outbox: an event lost in a crash between commit and send is the web's
   refetch to fix.

"After the commit" holds without new machinery: every service already returns the result of
`prisma.$transaction(...)`, which resolves after the commit, so the send is the next statement,
never inside the callback. The rule goes to `ai/rules/api.md`.

## Changes (if the recommendations are accepted)

- `packages/shared/realtime`: event names in `SOCKET_EVENT`, a `TAB_ID_HEADER` constant, the payload
  schemas and types, `accessRevokedSchema`.
- `apps/api/common/request-context`: the `AsyncLocalStorage` and its middleware (reads `X-Tab-Id`).
- `modules/realtime`: `RealtimeService` adds the `originId` to every payload, catches a failed send,
  and has `revokeAccess({ userIds, workspaceId, projectIds })`.
- Services: `ProjectsService`, `StatusesService`, `TasksService` send after their change;
  `MembersService`, `ProjectGuestsService`, `WorkspacesService` (delete) and
  `ProjectsService.delete` call `revokeAccess`. `TaskHistoryService.clearAssignee` returns the
  touched project ids.
- Docs: `ai/rules/api.md` ("an event after saving"), `ai/rules/security.md` (revoking),
  `ai/map/api.md`, `ai/map/packages.md`, `README.md`; a decision record for the envelope and the tab
  id if the author confirms them.

## Tests (first, seen red)

- Shared: every event schema accepts a real payload and rejects a bad one.
- Unit: the tab id is read from a header (valid, missing, malformed).
- Integration, real Postgres and Redis, two socket clients: an edit of a task reaches the other
  client of the project room, carries the editor's `originId`, and reaches no client of another
  project or workspace; a moved task carries its neighbours; a deleted task carries its subtasks;
  project events reach the workspace room; a failed request and a no-op send nothing; a removed
  member leaves the workspace and project rooms on both instances and gets `access:revoked`; a
  demoted one, a removed guest, a deleted project and a deleted workspace likewise; a guest of
  another project and a user of another workspace get nothing.

## Verification

The six checks of `AGENTS.md`; integration tests on throwaway Postgres and Redis containers; by hand
against my own server: every changed endpoint with curl (happy path, `400`, `401`, `404`, a foreign
record), and two Node socket clients on `WEB-3`: an edit reaches the second client and not a foreign
room, and removing the second from the workspace takes it out of the room and sends it
`access:revoked`.
