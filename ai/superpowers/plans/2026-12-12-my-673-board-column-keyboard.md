# Board column from the keyboard

**Goal:** MY-673. Behavior is in `../specs/2026-12-12-my-673-board-column-keyboard.md`. No change to
the API, to `packages/shared` or to the layout CSS.

**Decisions:** `dnd-kit-for-drag-and-drop`.

## Author's answers (issue, 2026-12-12)

- The fix is a wrapper over `sortableKeyboardCoordinates`: while a column is dragged it passes the
  library only the column droppables, no cards. If the test shows the jump remains, an own
  `coordinateGetter` that moves the column exactly to the neighbouring column.

## Cause (confirmed)

`sortableKeyboardCoordinates` (`@dnd-kit/sortable`) takes every droppable on the right of the active
rect as a candidate, cards included, and picks the nearest by `closestCorners`. The cards of the
dragged column itself sit a padding to the right of its left edge, and cards of the next columns are
as near as their columns, so the pick is a card; the sensor moves the column to that card's corner
and `detectBoardCollisions` (`closestCenter` among columns) then reads the moved position. The old
test layout hid it: cards had the same `left` as their column and the column was taller than the
cards, so a column always won.

Found while checking in the browser: columns have one `top`, so the move is purely horizontal.
`KeyboardSensor` then scrolls the strip and returns without moving the dragged column (the code path
"the scroll alone will trigger the new container"); the column rides the scrolled content and stays
over itself. It moves the column with the scroll only when the vertical delta is not zero.

## Choices made in this plan

- **The wrapper is enough for the jump** (test below), so no own getter. It filters
  `context.droppableRects` (the library skips a droppable that has no rect) and is used only when
  the active id is a column; cards keep `sortableKeyboardCoordinates` untouched.
- **A step of 1px keeps the scroll case moving.** When the library returns the same `y` as the
  current one, the wrapper returns `y + 1`; the next press alternates back. No visual change,
  `closestCenter` ignores it.
- **Util `detectBoardKeyboardCoordinates(columns)`** in `features/board/utils`, next to
  `detectBoardCollisions`, which it mirrors (same `columns` argument). `useBoardDrag` builds the
  sensor after `columns`.

## Tasks

1. Test first, seen red: the layout stub gets the shape of the real board (cards a padding inside
   their column, a column about as tall as four cards), which turns the existing column tests red; a
   new test of a six-column board with four cards per column moves a column right, right, left and
   checks the announcement names each neighbour. Then the util and the hook change; one `fix:`
   commit with the test.
2. Docs: the board line of `ai/map/web/features.md`, the plans index.

## Verification

The six commands of `AGENTS.md`; by hand in the browser (desktop and 390 px, real keys, both
schemes): board `WEB` of the demo data, a column from `Беклог` right three times and left twice,
drop and `Escape`; a card moved with all four arrows. The scroll case cannot be unit-tested (jsdom
does not scroll), so it is checked by hand.
