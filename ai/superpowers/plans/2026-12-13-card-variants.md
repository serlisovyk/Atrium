# Board card stripe

**Goal:** MY-669: a new look for the board card (`BoardCard`): a stripe in the status colour.
Behavior is in `../specs/2026-12-13-card-variants.md`.

**Decisions:** `visual-style-clarity-lucide-in-ui` (the style in force: raised panels, soft
shadows), `own-components-and-css-modules`.

## Author's answers (issue, 2026-12-12 and 2026-12-13)

1. Three variants were compared live (a stripe, a gradient of the status colour, a lift on hover),
   on demo data, in both themes and at 390 px, through a temporary board param that lived only on
   the branch.
2. The author chose **a-status**: a 4 px stripe along the left edge in the status colour. The
   priority stripe, the gradient and the hover lift are dropped.

## Choices made in this plan

- **Data attribute.** `BoardCardContent` sets `data-status` (the colour of the card's status) on the
  card; the module maps it to `--card-status` and draws the stripe as a one-layer
  `background-image`, so it follows the rounded corners and adds no element.
- **Status colour on the card.** `BoardCardData` gets `statusColor` (set by `groupBoard`), so a card
  and its drag overlay know the colour without the column.
- **Colours are tokens.** `--color-status-*`, both themes; text keeps `--color-text` /
  `--color-text-muted` on the unchanged surface, so contrast does not drop.
- **Unchanged:** the focus ring, the dashed placeholder of a dragged card, the lifted overlay
  (`data-lifted`), the hover fill. No decision record: a thin colour marker on the existing panel
  stays within `visual-style-clarity-lucide-in-ui` and the «colour is a marker» rule of `css.md`.

## Tests

- `groupBoard`: a card carries the colour of its column's status.
- `BoardCard`: the card carries `data-status`.

## Docs

The projects map line about the board card names the stripe.
