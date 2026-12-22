# The board: drag and drop

Spec for MY-505: cards and columns of the board move by drag. The board is
`2026-12-09-board-columns.md`, the move API is `2026-12-08-board-api.md`
(`POST .../tasks/:number/move`) and `PATCH .../statuses/:id/position`
(`2026-12-07-statuses-with-categories.md`). The author decided the touch gesture and the rights
(2026-12-09).

## What moves

- A card moves inside its column and into another column, between two cards, into an empty column or
  to the end of a column. Subtasks are cards and move the same way.
- A column moves among the columns by its header, sideways.
- Who: an owner, an admin and a member take any card; a guest takes only a task assigned to them,
  but may drop it between cards of other people. Only an owner and an admin reorder the columns (the
  API checks the same). An archived project has no dragging at all.
- What a person cannot move shows no sign of moving: no handle, no pickup by keyboard.

## How it starts

- Mouse: a press on the card or the column header, then a move of 5 px; a click without that move
  still opens the task. The click after a drag opens nothing.
- Touch: the whole card (or the header) is picked up by a press of 250 ms; a finger that moves more
  than 5 px before that is a swipe, so the strip still scrolls at 390 px. There is no separate
  handle.
- Keyboard: the title link of a card (a button with the name of a column in its header) takes the
  focus as before. `Space` picks it up, the arrows move it (up and down inside a column, left and
  right to the next column), `Space` drops it, `Escape` puts it back. `Enter` on a card opens the
  task as before.
- Near the edge of the board a drag scrolls the strip.

## What happens on drop

- The card stands in its new place at once. The client sends `statusId` and the two neighbours (the
  card above, the card below, `null` at an end), never a rank. A drop where the card was sends
  nothing.
- When the server refuses or does not answer, the card returns to where it was and a toast says «Не
  вдалося перемістити задачу» with the reason (the same texts as a form error: archived, general).
  The board is refetched after a successful move, so a status that closes a task shows its closing.
- A column stands in its new place at once and `PATCH .../position` gets the column before it
  (`afterId`, `null` for the first). A refusal returns it with the same kind of toast.
- While a card is over another column, the cards of that column part to open its place.

## Screen readers

The pickup instruction and the announcements (picked up, over a place, dropped, cancelled) come in
both languages: the card or column title, the column, and the place as «2 з 5».

## Look

- The picked card is lifted: a shadow and a slight tilt on the copy that follows the pointer; its
  place in the column stays as a dashed outline. A picked column is lifted by a shadow the same way.
- The neighbours slide apart with `--duration-base` and `--ease-standard`; the tokens are `0ms`
  under `prefers-reduced-motion`, so nothing slides, and the tilt is a still pose, not motion.
- Light and dark use the tokens only. The card does not select its text on a long press.

## Not here

Dropping a card onto a card to make a subtask, several cards at once, moving a card between
projects, real-time patches of the board from other tabs (the events exist, their client is a later
issue).
