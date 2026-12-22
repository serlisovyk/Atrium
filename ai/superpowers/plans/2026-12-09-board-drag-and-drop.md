# The board: drag and drop

**Goal:** MY-505: cards and columns move by mouse, touch and keyboard, optimistically. Behavior: the
spec of the same name. Builds on MY-504 (the board) and MY-503 (the move API). No change to
`apps/api` or `packages/shared`.

**Decisions:** `tanstack-query-for-server-state`, `query-client-defaults`, `own-fractional-ranks`,
`own-components-and-css-modules`; a new record for dnd-kit.

## Author's decisions (2026-12-07 and 2026-12-09, final)

- **dnd-kit with a keyboard sensor** (`@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`:
  the stable line; `@dnd-kit/react` is pre-1.0).
- **Touch:** the whole card is picked up after about 250 ms with a small tolerance of movement (5
  px), so a swipe still scrolls the columns at 390 px; no separate handle.
- **Columns** are reordered by their header, only owner and admin, through the existing
  `PATCH statuses/:id/position`.
- **A guest** drags only the tasks assigned to them (the move API enforces it); **an archived
  project** has no dragging.

Nothing is left to decide in the plan.

## Choices made in this plan

- **One sortable per card and per column.** `DndContext` wraps the strip in `Board`; every column is
  a `SortableContext` of its cards (vertical) inside a `SortableContext` of the columns
  (horizontal). A card is a `useSortable` item, a column is one too (its droppable takes a card
  dropped on an empty column or on the gap). Sensors: `MouseSensor` (5 px), `TouchSensor` (250 ms, 5
  px), `KeyboardSensor` with `sortableKeyboardCoordinates`, start `Space`, so `Enter` keeps opening
  the task. The pointer sensors are mouse and touch, not `PointerSensor`, so that a touch can be
  delayed. The `Space` activator is the title link, so `TaskLink` takes `ref` and the
  `aria-describedby` of the instructions.
- **A copy follows the pointer** (`DragOverlay`, a portal), so the scrolling strip does not clip a
  card dragged out of it; a column drags itself, on the horizontal axis only.
- **The preview is derived, not copied.** While a card is dragged a small piece of UI state holds
  its placement (column and the two neighbours); the columns are `groupBoard` of the tasks with that
  placement applied by the pure `placeTask`. Nothing of the server data goes into state, and the
  same `placeTask` is the optimistic patch of the cache.
- **Rights.** `getTaskAccess(...).canChangeStatus` decides which cards are draggable (a guest: own
  cards; an archive: none), exported from `features/tasks`. A column drags when the role is in
  `MANAGER_ROLES` and the project is not archived. The droppables stay enabled for everybody.
- **Optimistic update.** `useMoveCardMutation` (board queries, `boardService.move`) patches the
  board query in `onMutate` after `cancelQueries`, returns the previous board as the context and
  restores it in `onError`; `meta.invalidates` refreshes the tasks and the board after success.
  `useMoveStatusMutation` (statuses) gets the same for the statuses and the board caches and is
  exported to the board; the settings list gains the optimistic move with it. `ai/rules/react.md`
  states the pattern.
- **The toast.** The board hook passes `onError` to `mutate`: `board.moveError` with the reason
  `errors.form.<kind>` from `toFormErrorKind(parseApiError(error).code)`, shown by `useShowToast`.
- **Strings.** `board.moveError`, `board.drag.*` (instructions, announcements) in both locales.
- **Test stub.** `stubTasksApi` answers the move (`failMove`, `holdMove`, a guest only moves own
  tasks) and `PATCH .../position`; a spec of the board stubs `getBoundingClientRect` by the position
  in the DOM, since jsdom has no layout and the keyboard sensor needs rectangles.
- **Real gestures** (mouse, touch, scroll near the edge, the look) are not in jsdom: they are
  checked in the browser by hand.

## Tasks

Commits on `my-505-board-drag-and-drop`; each with its tests written first and seen red.

1. **Docs.** This plan and the spec (`docs:`).
2. **Move a card.** The dependency, `placeTask`, `getPlacement`, the service and the mutation with
   the rollback, `useBoardDrag`, the sortable cards with the overlay, the sensors, the rights, the
   toast, the English and Ukrainian texts of the announcements. Tests first: the keyboard move
   changes the DOM before the server answers; a refusal returns the card and shows the toast; a
   guest cannot pick up another's card; an archive has no pickup; a move to an empty column; a drop
   in place sends nothing (`feat:`).
3. **Move a column.** `moveStatusAfter`, the optimistic status mutation, the sortable columns by the
   header, rights. Tests first: the keyboard move reorders at once and sends `afterId`; a refusal
   returns it; a member cannot pick a column up (`feat:`).
4. **Look.** The lifted card and column, the placeholder, the motion, touch-callout off; checked in
   the browser at both widths and in both schemes (`feat:`; CSS is not unit-tested).
5. **Docs.** The decision record, `ai/rules/react.md`, `ai/map/web.md`, the README line (`docs:`).
