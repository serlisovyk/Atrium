# Route and dialog data is warmed through the query cache, not the router's

Date: 2026-12-19 · Status: accepted

## Context

Links gave no sign of what they open, and every page and task dialog showed a skeleton after the
click. TanStack Router can preload on hover, but its own preload cache would be a second copy of
what TanStack Query already keeps (`2026-12-04-tanstack-router.md`,
`2026-12-04-tanstack-query-for-server-state.md`).

## Decision

- `defaultPreload: 'intent'` and `defaultPreloadStaleTime: 0`: a hover runs the loader, the router
  keeps nothing.
- A loader reads through the query cache (`query` with `staleTime: 'static'`) and awaits only on
  `preload`.
- A task link prefetches the dialog's data after 150 ms of a mouse or a pen; never on a touch or
  during a drag.
- Queries filled this way set `PREFETCH_STALE_TIME` (10 s) so mounting the screen does not fetch
  again.

## Consequences

- No double request after a hover; a visit without a hover starts its request in the loader and
  keeps the skeleton.
- Data is shown up to 10 s old after a hover; real-time events and mutations still invalidate it.
- Rejected: awaiting every loader (a slow API leaves the old page and a blank wait instead of a
  skeleton).
- Rejected: the router's preload cache (a second owner of freshness next to the query client).
