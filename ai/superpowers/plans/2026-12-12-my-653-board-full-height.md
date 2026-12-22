# The board fills the window

**Goal:** MY-653. Behavior is in `../specs/2026-12-12-my-653-board-full-height.md`. No change to the
API, to `packages/shared` or to `packages/ui`.

**Decisions:** `dnd-kit-for-drag-and-drop`.

## Author's answers (issue, 2026-12-12)

- Below 48rem the board stays as it is: the column grows down, the page scrolls, one column at a
  time with snap. The full window height and the scroll inside a column apply from 48rem only.

## Choices made in this plan

- **Autoscroll of dnd-kit is enough; no custom scroller.** `@dnd-kit/core` 6.3.1 (installed) enables
  autoscroll by default and takes the scrollable ancestors of the node under the pointer
  (`overNode`, else the active node): the column list, the strip and the window. So hovering a card
  of any column scrolls that column's list and the strip, no `autoScroll` option and no code.
  Checked in the browser; if a gap shows (the pointer over empty column space, which has no list
  ancestor of its own), the answer is a layout fix, not a scroller.
- **Height from the screen, not from the window.** The project screen gets `data-fill` on the board
  view. On a wide screen its CSS gives it the window height minus the fixed parts of the shell
  (header, layout and main paddings, all tokens) as a `min-block-size`, lays it out as a flex
  column, and the board takes the rest (`flex: 1 1 0`: a bare `flex: 1` has a percentage basis,
  which is the content height in a container of indefinite height, so the board would grow with its
  longest column) with a minimum height of 20rem; on a very short window the page scrolls. This is
  the one change outside `features/board` (`ProjectScreen` and its CSS). Not a change of
  `BaseLayout`: only this view needs a bounded height.
- **Board and column.** In `board.module.css` the strip is `align-items: stretch`,
  `overflow-y: hidden` on wide screens. The column becomes a flex column with a fixed header; the
  list is the scroll area (`overflow-y: auto`, `min-height: 0`), with padding so focus rings and the
  drop outline are not clipped. The strip has `contain: inline-size`, else a flex column screen
  takes the width of all columns and the page scrolls sideways. The skeleton needs no change: it is
  short and the screen height is bounded by the screen. Everything under `@media (width >= 48rem)`,
  the base rules stay the phone layout.
- **Scroll area of an empty column** needs nothing: the dashed hint is a plain block above the empty
  space.

## Tasks

1. `ProjectScreen`: `data-fill` on the board view, its CSS. Test first: the screen has
   `data-fill="true"` on the board view.
2. Board and column CSS as above. Test first: a CSS spec that the vertical scroll and the fixed
   height rules live only under `(width >= 48rem)`, so the phone layout cannot regress.
3. Docs: the board line of `ai/map/web/features.md`, the plans index.

## Verification

The six commands of `AGENTS.md`; by hand in the browser (desktop and 390 px, keyboard and mouse,
both schemes): board `WEB` of the demo data, a long column, a card dragged to the bottom of it, a
drag across columns with the strip scrolled, skeletons, an empty column, the sprint bar, a column
reorder.
