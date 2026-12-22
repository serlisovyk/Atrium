# A project room is left by an event, a workspace room is not

Date: 2026-12-20 · Status: accepted

## Context

`2026-12-09-events-invalidate-the-cache.md` said the API has no event to leave a room. Since the
presence work there is one for a project (`project:leave`, `leaveProject` of the gateway), and the
web sends it when the page of a project closes. For a workspace there is still none. Joining has no
reply (`2026-12-20-room-join-has-no-reply.md`).

## Decision

- A tab leaves a project room with `project:leave`, sent by `keepRoomJoined` from the cleanup of
  `useProjectRoom` and `useProjectRooms`, only while the socket is connected. The leave is queued
  with the joins of that socket and sends the new presence list
  (`2026-12-09-presence-from-live-sockets.md`).
- A tab does not leave a workspace room: `useWorkspaceRoom` passes no leave event and the API has
  none. The room ends with the socket, or when the access is lost (`revokeWorkspaceAccess`).
- A tab may therefore still hear a workspace it left, and a project whose leave was not sent (a
  closed socket). A handler acts only on what is open: project events compare `projectId` with the
  open project; workspace events invalidate only the queries of the open workspace's slug.

## Consequences

- No state hangs on a workspace room except its events, and they only invalidate a list: a stray one
  costs at most a refetch. A project room carries presence, so a stale one would show a person who
  left.
- A client that needs a workspace leave (a room with state) needs a new event and a new record.
- Rejected: `workspace:leave` now: its only effect would be fewer stray refetches after a workspace
  switch, at the cost of a new event, a schema and tests.
