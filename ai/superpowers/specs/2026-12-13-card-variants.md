# Board card stripe

Spec for MY-669: the look of a task card on the board. Web only; no change to `apps/api` or
`packages/shared`.

- A card has a stripe 4 px wide along its left edge, in the colour of the status of its column
  (gray, blue, green, yellow, orange, red, purple, pink), in both themes. The stripe follows the
  rounded corners of the card.
- The card is otherwise as before: the key, the title, the labels and the meta row, the hover fill,
  the focus ring when the link is focused by keyboard.
- While a card is dragged, the lifted overlay has the stripe too, and the dashed placeholder in the
  column does not change. A card that moves to another column takes the colour of that column.
- A status colour is never the only cue: the column heading names the status.
