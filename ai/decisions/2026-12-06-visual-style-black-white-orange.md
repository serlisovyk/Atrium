# Visual style "Clarity" in black, white and orange

Date: 2026-12-06 · Status: superseded by 2026-12-07-visual-style-white-on-dark-orange.md

## Context

The teal accent of the "Clarity" style did not please the author, the dark scheme least of all. The
new look is black, white and orange, close to Galaxy Watch Orange: a contrasty light scheme (grey page,
white cards) and a black dark scheme. Text links also looked foreign with the browser's underline.

## Decision

- Everything of `visual-style-clarity-lucide-in-ui` stays in force (Geologica, shape, lucide icons, the
  3:1 floor for the only cue of a control) except its palette line.
- Palette: light page `#e8e8e5`, white cards, orange fill `#ff6b1a`; dark page `#000`, cards
  `#121212`, orange fill `#ff7a1f`; text on the fill is `#0a0a0a`. Exact values live in the tokens.
- Orange text and links are darker than the fill: `#b03608` light, `#ff8a3d` dark (4.5:1 on every
  surface). The focus ring has its own token, `--color-focus-ring` (`#c2410c` / `#ff7a1f`): the fill
  is 2.3:1 on the light page and cannot be a ring.
- `--color-border-subtle` is the soft grey of cards and panels; `--color-border` is the 3:1 boundary of
  fields. The first avatar keeps its teal values; it no longer follows the accent.
- Links in text: accent text, weight 500, no underline, underlined on hover and keyboard focus.
  The rules are element-level (`a`, `a:where(:hover, :focus-visible)`) in the reset; a component class
  overrides them.

## Consequences

- A new colour still needs a value in both schemes and a pair in `tokens.spec.ts`.
- Rejected: `#c2410c` as light accent text (4.2:1 on the page), the fill orange as the light focus ring.
