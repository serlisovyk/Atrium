# Process: the decision on leaving a socket room

**Goal:** MY-748. `2026-12-09-events-invalidate-the-cache.md` says «The API has no event to leave a
room», but `project:leave` exists (`leaveProject` in the gateway) and the web sends it
(`keepRoomJoined`, third argument). Only the workspace room has no leave. No spec: no behavior
changes, docs only.

## Checked in the code

- Gateway: `JOIN_WORKSPACE`, `JOIN_PROJECT`, `LEAVE_PROJECT`; no `LEAVE_WORKSPACE`. `leaveProject`
  also sends the presence list.
- Web: `useProjectRoom` and `useProjectRooms` pass `LEAVE_PROJECT`, `useWorkspaceRoom` passes none.
  Project handlers compare `event.projectId` with the open project; the workspace handlers
  invalidate the queries of the open workspace's slug.
- Join without a reply: `2026-12-20-room-join-has-no-reply.md`, only pointed to.

## Changes

1. New record `2026-12-20-rooms-left-by-event-for-projects.md`: a project room is left by
   `project:leave`, a workspace room by no event (it ends with the socket or the access); a handler
   still acts only on the open project or workspace; restates the old line's still-valid point.
2. `2026-12-09-events-invalidate-the-cache.md`: status `partly superseded by` the new record, the
   stale line marked with the replacing record (the other points stay in force).
3. `ai/decisions/README.md`: one line for the new record, `(partly superseded)` on the old one.
4. `ai/superpowers/plans/README.md`: one index line.

## Verification

`pnpm verify` (docs only: format, `docs:check`).
