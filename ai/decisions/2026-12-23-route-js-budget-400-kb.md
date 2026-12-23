# The route chunk budget is 400 kB

Date: 2026-12-23 · Status: accepted

## Context

`Route JS` of `.size-limit.json` sums every chunk but the entry, so it grows with each new page even
when no visit loads more. It stood at 352 of 360 kB. What every visit loads has its own limit.

## Decision

- `Route JS`: 400 kB. `Entry JS` and `All CSS` are unchanged.
- The way the bundle is split and measured stays as in `bundle-budget-entry-and-route-chunks`.

## Consequences

- A new page fits without a change of the budget; a page that lands in the entry is still caught.
- Rejected: cutting code to stay under a sum that only counts pages; raising `Entry JS`.
