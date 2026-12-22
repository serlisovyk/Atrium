# Select arrow at the field edge

**Goal:** MY-487: the arrow of every `SelectField` sits inside the field with the same inset as the
text, and a long value is cut before it, not under it.

**Spec:** none. Only the look changes; the options, the keyboard and the value stay the browser's
own.

**Decisions:** none touched.

## The author's answers (2026-12-07, final)

- The arrow is lucide `ChevronDown`, 16 px, stroke `ICON_STROKE_WIDTH`, inset from the right edge by
  `--space-3`.
- `appearance: none` on the select; `padding-inline-end` reserves room, so a long value is cut
  before the arrow.
- The arrow is in the text colour in both themes, muted when the select is `disabled`.
- A click on the arrow opens the list: the arrow ignores pointer events.

## Choices made in this plan

- **Markup.** A `.control` wrapper (`position: relative`, grid) around the `<select>` and the icon;
  the icon is absolutely placed at the inline end and vertically centred. Alternative: a CSS
  `background-image` arrow; rejected, the rules forbid hand-drawn icons and a data-URI cannot follow
  `currentColor`.
- **Size token.** 16 px has no token (`--icon-size` is 20 px), so `--icon-size-sm: 1rem` joins the
  icon group in `tokens.css`; `padding-inline-end` is
  `calc(var(--space-3) * 2 + var(--icon-size-sm))` (inset, arrow, gap equal to the inset).
- **Disabled.** The arrow follows the native state (`.select:disabled + .arrow`) and is muted by
  `--color-text-muted` plus the same `--opacity-disabled` the select has. The select keeps its own
  `:disabled` rule.
- **Existing `.select` rule stays in place**, only declarations are added (MY-481 adds transitions
  to it).
- **Long values.** The wrapper and the field are `minmax(0, 1fr)` / `min-width: 0`, otherwise the
  widest option sets the width of the select and pushes it out of a grid form instead of being cut
  (`css.md`, "Layout and states").
- **Test.** The arrow is decorative: `aria-hidden` on the svg, and no new role or name appears in
  the accessible tree (the existing label and option tests keep passing).

## Files

- `packages/ui/src/components/select-field/select-field.tsx`, `select-field.module.css`,
  `select-field.spec.tsx`; `packages/ui/src/styles/tokens.css`.
- Docs: `ai/map/packages.md` and `ai/rules/css.md` only if the token list is named there (it is
  not), the index of plans.

## Tasks

Commits on `my-487-select-arrow`; each one with its tests, the whole suite green.

1. **Docs.** This plan (`docs:`).
2. **Arrow.** Test first: the arrow renders inside the field and is `aria-hidden`; red for the
   missing icon. Then the markup, the token and the CSS (`fix:`).

## Verification

The checks of `AGENTS.md`. In the browser, desktop and 390 px, both schemes, keyboard and mouse: the
invite dialog (role, expiry, uses), a long value, the disabled state, a click on the arrow.
