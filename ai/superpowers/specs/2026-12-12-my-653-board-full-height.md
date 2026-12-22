# The board fills the window

Spec for MY-653: the height of the board of a project and where its scrollbars are.

## Today

The board grows with its longest column, so the page scrolls and the horizontal scrollbar of the
strip sits right under the cards, in the middle of the screen or far below the fold.

## Behavior

- **Wide screen (48rem and up).**
  - The board fills the window height under the project header (and the sprint bar, with sprints
    on): the page itself does not scroll on the board view.
  - The horizontal scrollbar of the strip is at the bottom of that area, always in view.
  - Each column scrolls vertically inside itself; its header (title, count, «+») stays in place.
  - A short column is as tall as the strip, an empty column keeps its dashed hint at the top.
  - On a very short window the board keeps a minimum height and the page scrolls instead.
- **Phone (below 48rem).** As before: a column grows downwards, the page scrolls, the strip moves
  one column at a time with snap.
- **Dragging.** A card dragged to the top or bottom edge of a column scrolls that column; at the
  left or right edge the strip scrolls. A card can be dropped at the bottom of a long column, and
  across columns with the strip scrolled. A column dragged by its title keeps working.
- **Loading.** The skeleton columns take the same height rules and never make the page taller than
  the window.
- **Keyboard and focus.** Focus rings of cards and of the board strip are not clipped by the scroll
  areas; the strip stays focusable and the cards in a column are reached by Tab as before.
- Other views (list, backlog) and the other project pages are not changed.
