# Visual style "Clarity", with lucide icons in `packages/ui` too

Date: 2026-12-05 · Status: superseded by 2026-12-06-visual-style-black-white-orange.md

## Context

The first "Clarity" record kept `packages/ui` free of an icon library, so the package drew its own
glyphs (the menu check, then the close button of the dialog and the toast). The author chose to draw
every icon from one library instead of keeping hand-drawn copies of icons `lucide-react` already has.

## Decision

- Typeface Geologica (OFL-1.1, Cyrillic including Ukrainian), self-hosted through
  `@fontsource-variable/geologica`, loaded by `apps/web`.
- Palette: a cool off-white page, white raised panels, teal accent (`#0f766e` light, `#2dd4bf` dark)
  with a soft accent tint for active and checked states; exact values live in the tokens.
- Shape: raised panels with large radii and soft shadows, pill buttons and navigation items.
- Icons come from `lucide-react` (ISC) in `apps/web` and in `packages/ui`: one version through the
  pnpm catalog, one stroke width, `ICON_STROKE_WIDTH` of `@atrium/ui`. No hand-drawn SVG icons.
- The 3:1 boundary floor applies where the boundary is the only cue (inputs, checkboxes, toggles). Buttons named by a visible label or icon, and popover panels, may use `--color-border-subtle`.

## Consequences

- Every later screen uses these tokens; a new look is a new record, not ad-hoc colours.
- `lucide-react` is a dependency of `@atrium/ui`, external in its build like `@floating-ui/dom`.
- Rejected: a font CDN (a third-party request on every load and no offline dev), `system-ui` (no
  identity, different on every OS), the "Calm" and "Structure" directions (the author's choice), own
  SVG icons in `packages/ui` (copies of glyphs the library already has, drawn with a different stroke).
- Fixel (a Ukrainian OFL typeface) stays an option if Geologica is ever replaced.
