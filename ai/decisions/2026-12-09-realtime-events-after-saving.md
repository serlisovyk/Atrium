# Real-time events after saving, with the tab id

Date: 2026-12-09 · Status: accepted

## Context

The gateway (decision `socket-io-with-redis-adapter`) needs events for the board: what an event
carries, how the tab that made a change recognises its own echo, and when an event may be sent.

## Decision

- An event carries the whole entity as the REST response gives it (`project`, `status`, `task`), the
  neighbours `beforeId` and `afterId` for a move (ranks are not in the entities) and the ids for a
  delete. A change that touches many rows sends `project:resync`; a parent whose subtask progress
  changed gets its own `task:updated`.
- Every payload has `originId`: the header `X-Tab-Id` (a UUID the tab makes once per page load),
  `null` when missing or malformed. The tab id reaches `RealtimeService` through an
  `AsyncLocalStorage` set by a middleware (`common/request-context`), so no service signature
  carries it.
- Project events go to the workspace room only, so a guest sees them on the next load; task and
  status events go to the project room. Access taken away sends `access:revoked` to the personal
  room after the sockets left the rooms.
- An event is sent after the commit and a failed send is logged, never a `500`. There is no outbox:
  an event lost between the commit and the send is repaired by the web refetching.

## Consequences

- Events can arrive late, twice or not at all; the client orders them by `updatedAt` where it exists
  and refetches after a reconnect.
- A tab without an id gets its own echo.
- Rejected: only ids and `updatedAt` (a request per tab per event, and statuses have no
  `updatedAt`); the socket id as the tab id (unknown before connecting, new at each reconnect); a
  `parents` field in task events.
