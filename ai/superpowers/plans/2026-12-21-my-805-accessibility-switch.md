# Accessibility switches on `Switch`

**Goal:** MY-805. `AccessibilitySwitch` repeats `Switch` of `@atrium/ui` except for the icon on the
left. No spec: behavior does not change. Follows `own-components-and-css-modules`.

## Design

- **`@atrium/ui`:** `Switch` gets an optional `icon` (`LucideIcon`, drawn with `ICON_STROKE_WIDTH`
  and `aria-hidden`) before the text; the `.icon` style moves into `switch.module.css` from the
  accessibility switch. Row padding, gap, sizes and tokens are already the same, so the screen keeps
  its look.
- **`apps/web`:** `AccessibilitySettings` renders `Switch` with `icon`, `label`, `description`;
  `components/accessibility-switch/` and `AccessibilitySwitchProps` are removed.
- **Showcase:** `switch` section gets a variant with an icon.

## Steps

1. `docs:` this plan.
2. `feat:` `icon` in `Switch`: spec first (rendered, `aria-hidden`), code, showcase variant.
3. `refactor:` `AccessibilitySettings` on `Switch`, the old component, its CSS and type removed.

## Verification

- `pnpm verify`, `pnpm size`.
- In the browser on an own stack: the accessibility screen and `/account/notifications`, desktop and
  390 px, keyboard (`Space`) and mouse, both schemes; the accessibility screen compared with `main`.
