# Route preload and task prefetch on hover

**Goal:** MY-700. Hovering a link warms the route's data; hovering a task warms the data of its
dialog. The spec is `ai/superpowers/specs/2026-12-19-my-700-route-prefetch.md`. Applies the record
`2026-12-06-query-client-defaults.md` (the client sets no `staleTime`, so a query is stale at once:
a prefetch and the screen must not fetch twice) and `2026-12-04-tanstack-router.md`. Author
decisions (2026-12-19): `defaultPreload: 'intent'`, `defaultPreloadStaleTime: 0` (TanStack Query
owns freshness; the router's own preload cache is off, a click re-runs the loader which answers from
the query cache); a `loader` that warms the query cache for the project index route and «Мої
задачі»; settings, log, analytics and trash get none.

## Changes

1. **Router** (`app/router.ts`): `defaultPreload: 'intent'`, `defaultPreloadStaleTime: 0`.
2. **Loaders through the query cache**: `ensureQueryData` is deprecated in the installed TanStack
   Query, its replacement is `queryClient.query({ ...options, staleTime: 'static' })`.
   `loadWorkspace` and `loadProject` move from `staleTime: 0` to it; `loadTasks` already uses it
   (errors and `notFound` stay as they are). The transfer-of-workspace mutation invalidates the
   workspace, as the loader no longer revalidates it on every visit.
3. **Query options** exported where a loader or a prefetch shares them (`API_QUERY_KEYS` unchanged):
   board, task list, members, labels, my tasks, task feed (`infiniteQueryOptions`), task links, task
   time entries.
4. **Project index loader** (`_project.tsx`): `loaderDeps` are the view and the sprint scope; the
   `loader` warms the visible view through `loadProjectView` (`features/projects/utils`): board (by
   scope) or the unfiltered list; other views nothing. It never throws. It awaits the data only when
   `preload` is set: a visit starts the request and the screen keeps its skeleton, so a slow API
   never leaves a blank wait and filters stay instant.
5. **«Мої задачі»** (`my-tasks.tsx`): `loader` with `loadMyTasks` the same way (awaits on `preload`
   only).
6. **Dialog prefetch**: `prefetchTaskDialog` (`features/tasks/utils`) runs the feed, the task with
   its links and the time entries (`query` / `infiniteQuery`, the replacements of `prefetchQuery`);
   `usePrefetchTask` (`features/tasks/hooks`) gives the pointer handlers of a task link: 150 ms
   after `pointerenter`, cancelled by `pointerleave`, no prefetch for `pointerType` other than
   `mouse` and `pen`, or while the link is `isPrefetchPaused`. `TaskLink` applies it, so the board
   card, the list row, the cards of the narrow list, the backlog, my tasks and the time report all
   warm the dialog. The board card passes `isSorting` of dnd-kit.
7. **Fresh data is not fetched again**: the three dialog queries share `PREFETCH_STALE_TIME` (10 s,
   `@shared/constants`) in their query options, as do the board, the task list and my tasks, used by
   the prefetch, the loader and the screen, so a click after a hover makes no second request;
   real-time events and mutations still invalidate them.
8. **Docs** (`docs:` commit): `ai/map/web/app.md` (preload, prefetch, where the loaders are),
   `ai/rules/react/` (when a route needs a `loader`; the `queryOptions` rule names the prefetch),
   the tasks map, and the decision record `2026-12-19-route-data-warmed-through-the-query-cache.md`.

## Tests, first and red

`task-link` prefetch spec (the real 150 ms delay): a hover prefetches feed, links and time entries
once after 150 ms; a pass shorter than the delay does not; `isPrefetchPaused` does not; a touch
pointer does not; a second hover within the stale time does not. `board-card` spec: no prefetch
during a drag. Loader specs: `loadWorkspace`, `loadProject` answer from the cache without a request.
Router spec: hovering a project link requests the board before the click and the page opens without
a skeleton.

## Verification

The checks of `AGENTS.md`; the browser against a throwaway API: the network panel at desktop and 390
px (touch emulation), hover then click on a project, a card and a row; «Slow 3G» shows the prefetch
does not delay the request of the open page; keyboard and mouse, both schemes.
