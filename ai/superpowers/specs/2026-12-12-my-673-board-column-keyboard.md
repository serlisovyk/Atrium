# Board column from the keyboard

Spec for MY-673: moving a board column with the keyboard.

## Today

On a board of six columns an owner focuses the title of the first column, presses `Space` and
`ArrowRight`: the announcement says the column is over the fifth one, the strip scrolls sideways and
the next arrow changes nothing. A column cannot be moved by one place from the keyboard.

## Behavior

- **`Space` picks the column up, `ArrowRight` / `ArrowLeft` move it over the neighbouring column.**
  One press, one place: the announcement names the column it is now over («Backlog над To do»), the
  next press names the next one. `Space` drops it there, `Escape` puts it back.
- **A board wider than the window.** When the neighbour is off screen the strip scrolls to it by one
  column and the announcement still names that neighbour.
- **Edges.** At the first or the last column the arrow in that direction does nothing.
- **Cards are not touched.** `ArrowUp` / `ArrowDown` inside a column and `ArrowLeft` / `ArrowRight`
  between columns move a card as before, and the announcement names the card or the column it is
  over.
- Mouse and touch dragging, who may drag and what is sent to the server are not changed.
