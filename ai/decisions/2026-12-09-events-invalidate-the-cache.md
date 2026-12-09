# Real-time events only invalidate the web cache

Date: 2026-12-09 · Status: accepted

## Context

The web app gets events (decision `realtime-events-after-saving`) that carry whole entities and the
neighbours of a move. It could patch the TanStack Query cache with them, or just mark the queries they
touch as stale and let them refetch.

## Decision

- An event handler calls `invalidateQueries` for the queries it touches, by keys from `API_QUERY_KEYS`. It
  does not call `setQueryData`; the REST response stays the one source of a shape and an order.
- A tab skips an event whose `originId` is its own tab id: its request already refreshed the data.
- After a reconnect every open query is refetched, the session query excepted; events of the gap are lost.
- Comment events are heard by the task feed of the open dialog only, and only for that task.
- Patching an entity by the event comes later, for one event type at a time, if a refetch is noticeable.

## Consequences

- One request per open query per foreign change: simple and always right, at the cost of traffic and a short
  delay on a big board.
- The code of an event is a list of keys; a placement by `beforeId` and `afterId` is never written twice
  (the optimistic move of the board is the only patch, and it stays).
- The API has no event to leave a room, so a tab may still hear a workspace or a project it left; a handler
  acts only on the open one.
- Rejected: patching from the start (a second implementation of the board order that must agree with the
  server's ranks); ignoring the echo by `updatedAt` (statuses have none).
