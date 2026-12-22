# Visual style "Clarity": black, white and orange, white on dark orange buttons

Date: 2026-12-07 · Status: accepted

## Context

After using the app the author found the black text on the bright orange button unpleasant to read,
although it passes (7.6:1). White on the bright orange does not pass (2.6:1). Selected and hovered
states were orange text on a soft orange tint: formally 5:1 to 7:1, but heavy to read.

## Decision

- Typeface Geologica (OFL-1.1, Cyrillic), self-hosted through `@fontsource-variable/geologica`.
  Shape: raised panels with large radii and soft shadows, pill buttons and navigation items. Icons
  from `lucide-react` in `apps/web` and `packages/ui`, one stroke width, no hand-drawn SVG.
- Palette: light page `#e8e8e5`, white cards, orange `#ff6b1a`; dark page `#000`, cards `#121212`,
  orange `#ff7a1f`. Orange text and links are darker than the fill (`#b03608` light, `#ff8a3d` dark,
  4.5:1 on every surface); the focus ring has its own token, `--color-focus-ring`.
  `--color-border-subtle` is the soft grey of cards and panels; `--color-border` is the 3:1 boundary
  of fields; the 3:1 floor applies where a boundary is a control's only cue. The first avatar keeps
  its teal values. Text links: accent text, weight 500, underlined on hover and focus, styled once
  in the reset. Exact values: the tokens.
- New: the primary button is white text on `#c2410c` (5.18:1), hover and pressed `#b03608`, the same
  in both schemes: `--color-primary`, `--color-primary-hover`, `--color-on-primary`. The bright
  `--color-accent` is for accents (logo, spinner, a selection border), never a button fill.
- New: a selected or hovered state has a neutral background (`--color-surface-sunken`) and the
  normal text colour; orange is only the marker (a check mark, an icon, a border). The active
  sidebar link is a neutral pill with an orange icon, no strip, collapsed or not.

## Consequences

- `--color-on-accent` is removed; a new fill needs its own `on-` token and a pair in
  `tokens.spec.ts`.
- Rejected: black text on the bright fill (the author's dislike); a strip on the active link (the
  author's last answer); `--color-on-accent` turned white (it would name a failing pair); `#c2410c`
  as light accent text (4.2:1 on the page); the fill orange as the light focus ring (2.3:1); a font
  CDN and `system-ui`; the "Calm" and "Structure" directions mocked up for the style.
