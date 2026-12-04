# TanStack Query owns server state

Date: 2026-12-04 · Status: accepted

## Context

Almost every screen shows data that lives on the server and changes under the user: a board that
teammates move, a chat, a schedule that is recalculated. The web app needs one place that holds this
data, knows when it is stale and can be updated by a real-time event.

## Decision

- TanStack Query is the only owner of server state in `apps/web`.
- A feature's service makes the request and validates the answer with the shared schema; its query
  file wraps the service into hooks. A component never calls `fetch` (`ai/rules/react.md`).
- A mutation invalidates or patches the queries it changes; a WebSocket event patches the same cache.
- Zustand is kept for small UI state only and never holds server data.

## Consequences

- There is one copy of every server record on the client, so a real-time update and an optimistic
  update meet in the same place.
- Loading, error and empty states come from the query, and every component that reads one renders
  them.
- Rejected: server data in a global store or in component state fetched by effects (a second copy
  that goes stale, and caching, retries and deduplication written by hand).
- Rejected: leaving fetching to a server-rendering framework (the live modules would still need a
  client cache).
