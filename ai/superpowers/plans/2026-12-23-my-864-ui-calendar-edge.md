# MY-864: a floating panel stays in the window

The calendar of the date field is cut by the bottom of the window when it fits neither below nor
above its field.

## Changes (`packages/ui`)

Two kinds of panel; both cap their height by `--popover-available-height`, written by
`utils/limit-height`, together with their own CSS limit where they have one, so there is one
scrollbar.

- Calendar (edge padding 8) and the default popover options (`Menu`, `PopoverChip`):
  `utils/fit-to-window`, `shift` with `crossAxis`, so the panel covers its anchor when needed.
  `limitShift` on the cross axis lets it leave the window together with the anchor.
- The two listboxes, which the person types into: `utils/fit-beside-anchor`, never over the anchor.
  `flip` takes the side with more room and the height is limited to it. `utils/hold-side` starts
  each computation from the current side and from the uncapped height: the list does not jump while
  typing, and it grows back.

The tooltip is a small label placed aside its anchor and stays as it is. Where a panel fits, its
position and size do not change.

## Verification

- Specs over the real `computePosition` with a fake platform, for both kinds.
- Headless Chrome: the task dialog at 1280×900, 1280×650, 390×844, 390×600 and 1280×360, the lists
  also at 390×360, in both schemes; the other panels near the bottom and right edges; positions
  compared with `main`.
