# Task list keeps the scroll

**Goal:** MY-651. Behavior is in `../specs/2026-12-12-my-651-task-list-scroll.md`.

**Decisions:** `tanstack-router`.

## Author's answers (issue, 2026-12-12)

1. Filters, sort and search never scroll the window (`resetScroll: false`).
2. A page change through `Pager`: if the top of the table (the cards list on narrow screens) is
   above the visible area, scroll to it, smoothly and at once under `prefers-reduced-motion`; if it
   is visible, stay.

## Choices made in this plan

- **One place for `resetScroll: false`.** `useTaskListSearch().change` is the only navigation of the
  view (filters, sort, search, reset, pages), so it passes `resetScroll: false`; the router never
  touches the scroll here.
- **The scroll to the table is the view's job.** `Pager` is shared with the admin users and the
  audit log and stays as it is. `TaskList` wraps the table or the cards in an element with a ref;
  `useScrollToList(page, isSettled)` returns that ref and `scrollWhenSettled()`, which `TaskList`
  calls right after it changes the page. If the element's top is above the viewport at that moment,
  the hook scrolls with `scrollIntoView({ block: 'start', behavior })` (`auto` under
  `REDUCED_MOTION_QUERY`, `smooth` otherwise) once the new page has loaded (`isSettled`, now
  returned by `useTaskList`), not at once: the old rows are replaced after the click, the browser's
  scroll anchoring then moves the window and cancels a smooth scroll that had already started.
- **Not in the hook of the search.** Scrolling lives next to the element it scrolls, not in
  `useTaskListSearch`.

## Changes

- `apps/web/src/features/task-list`: `change` with `resetScroll: false`; `useScrollToList`;
  `TaskList` uses them.
- No change to `apps/api`, `packages/shared`, `packages/ui` or `Pager`.

## Tests (first, seen red)

- `task-list.spec.tsx`: the sort header, the card sort select and the pager navigate with
  `resetScroll: false`.
- A page change with the top of the list above the view calls `scrollIntoView` (smooth) after the
  new rows are shown, with reduced motion `auto`; with the top visible it does not.

## Verification

The six commands of `AGENTS.md`; by hand in the browser (desktop and 390 px, keyboard and mouse,
both schemes): scroll a long list, change a filter, the sort, the search; use the pager from below
and from the top; back and forward.
