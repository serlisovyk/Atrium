# Board columns flicker after a drop

**Goal:** MY-650: a column dragged by its title moves smoothly, and after the drop nothing blinks.
No change to the API, to `packages/shared` or to what a second tab sees. No spec: observable
behavior stays as the decision `dnd-kit-for-drag-and-drop` states it (an optimistic move); this
fixes a frame it shows wrongly.

**Decisions:** `dnd-kit-for-drag-and-drop`, `events-invalidate-the-cache`.

## Author's answers

- The fix is picked after the diagnosis and goes straight to code, as long as dragging stays smooth.
  Stop and ask only if the fix removes the column animation or changes what a second tab sees in
  real time.

## Diagnosis

Measured in the browser (demo board `WEB`, six columns, mouse drag of a title,
`requestAnimationFrame` sampling of the column order and x positions):

- During the drag the strip is rendered in the old order with a `transform` per column from
  `useSortable`: no jitter, one position per frame.
- On release the strip was drawn **twice**: first in the **old order** with the transforms cleared
  (the dropped column snaps back to its old slot for about one frame), then, about 30 ms later, in
  the new order. The second draw is the "blink".
- Root cause: `useMoveStatusMutation.onMutate` awaits `cancelQueries` twice before it writes the new
  order into the statuses and board caches. `onDragEnd` clears the sortable transforms in the same
  tick, so the first render after the drop has the old order without transforms. A card does not do
  this because `useBoardDrag.dropCard` keeps its own `placement` state and sets it synchronously.
- The echo of the own tab is not the cause: the `status:*` event carries the tab's `originId` and
  `useSocketEvents` skips it. The settle refetch returns the order the cache already has, so it
  draws nothing new.
- The animation of the columns (`transition` while `data-sorting`) and `DragOverlay` (only for
  cards) do not clash.

## Fix

`useBoardDrag` keeps a `columnMove` state like the card `placement`: `dropColumn` sets it
synchronously, in the same update that ends the drag, the columns are grouped from
`moveStatusAfter(statuses, ...)` while it is set, and `onSettled` of the mutation clears it (by then
the cache holds the optimistic order, or the old one after an error, which is the rollback). The
mutation stays as it is: the settings screen uses it and the cache stays the optimistic source.
Neither the column animation nor the events change.

## Tasks

1. Test: a column dropped shows the new order in the very render of the drop (red on the old code:
   the old order). Fix in `useBoardDrag` with the `BoardColumnMove` type; one commit.
2. Check in the browser (desktop and 390 px, mouse and keyboard, both schemes, a second tab) and by
   the sampling script.
