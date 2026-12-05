# Visual style "Clarity": Geologica, teal, rounded raised panels

Date: 2026-12-05 · Status: superseded by 2026-12-05-visual-style-clarity-lucide-in-ui.md

## Context

The UI base of MY-396 shipped neutral placeholder tokens and `system-ui`; the author found it too
plain. Three directions were mocked up on a design canvas: "Calm" (Inter, indigo, dense, thin borders),
"Clarity" (Geologica, teal, rounded raised panels, pill controls) and "Structure" (IBM Plex, orange,
square grid). The author picked "Clarity" for a tool that serves both study and work.

## Decision

- Typeface Geologica (OFL-1.1, Cyrillic including Ukrainian), self-hosted through
  `@fontsource-variable/geologica`, loaded by `apps/web`.
- Palette: a cool off-white page, white raised panels, teal accent (`#0f766e` light, `#2dd4bf` dark)
  with a soft accent tint for active and checked states; exact values live in the tokens.
- Shape: raised panels with large radii and soft shadows, pill buttons and navigation items.
- Icons from `lucide-react` (ISC) in `apps/web`; `packages/ui` stays icon-library free.
- The 3:1 boundary floor applies where the boundary is the only cue (inputs, checkboxes, toggles). Buttons named by a visible label or icon, and popover panels, may use `--color-border-subtle`.

## Consequences

- Every later screen uses these tokens; a new look is a new record, not ad-hoc colours.
- Rejected: a font CDN (a third-party request on every load and no offline dev), `system-ui` (no
  identity, different on every OS), the "Calm" and "Structure" directions (the author's choice).
- Fixel (a Ukrainian OFL typeface) stays an option if Geologica is ever replaced.
