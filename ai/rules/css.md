# CSS Rules

Plain CSS with CSS Modules, checked by Stylelint (`stylelint-config-standard`) and formatted by
Prettier. No preprocessor, no CSS-in-JS, no utility framework, no UI kit (decision
`own-components-and-css-modules`).

## Where styles live

- A component's styles live in its own `*.module.css`, next to the component and named after it
  (`task-card.tsx`, `task-card.module.css`). The component imports the module and uses its class
  names; one module serves one component.
- Global styles live only in `packages/ui/src/styles/`: the reset and the design tokens. Nothing
  else is global. A text link is styled once there (an `a` rule and
  `a:where(:hover, :focus-visible)` in the reset, element-level specificity); a component that
  restyles its own `<a>` overrides it, a page does not repeat it.
- Class names in a module are camelCase (`.card`, `.cardTitle`, `.isActive` for a state): Stylelint
  enforces it, and the name is a property in TypeScript.
- No ids and no element selectors inside a module except for its own markup. No `!important`.
- No inline `style` for what a class can express.

## Tokens and themes

- Design tokens are custom properties in the tokens file: colours, spacing, radii, fonts. Groups:
  colour roles, shadows, spacing, radii, font family, size and weight, letter spacing, control and
  icon sizes. Icons come from `lucide-react` in every package, with `ICON_STROKE_WIDTH` of
  `@atrium/ui`; no hand-drawn SVG icons. A module never holds a raw hex value or a one-off size when
  a token fits.
- **Tokens are grouped:** in `:root` a blank line separates the groups (colours, shadows, radii,
  type, spacing, durations, opacity, layers). Sizes split the same way: layout (sidebar, header),
  controls, icons, the spinner, component sizes (brand mark, avatar, menu, text, dialog and toast
  widths), lines (border, focus ring). Lengths are `rem` tokens, not `ch`.
- Colour tokens are named by role (`--color-surface`, `--color-text-muted`), not by hue. One colour
  token is one declaration with `light-dark()` holding both values; `:root[data-theme]` forces one
  scheme and "system" is no attribute. Components never check the theme. `build.cssTarget` is
  `esnext`, so `light-dark()` ships native.
- There are two themes, light and dark. A new colour gets a value in both and a contrast check:
  4.5:1 for text, 3:1 for focus rings and for a boundary that is a control's only cue (inputs,
  checkboxes); buttons with a label or icon and popover panels may use `--color-border-subtle`.
- **Orange is a marker, not a state.** A selected, hovered or open state is `--color-surface-sunken`
  with the normal text colour; orange stays on the marker (a check mark, an icon, a border), never
  as text on an orange tint. A button fill is `--color-primary` with `--color-on-primary` text; the
  bright `--color-accent` is for accents (logo, spinner), not fills.
- A focus ring is drawn in `--color-focus-ring`, never in the accent fill: the fill does not reach
  3:1 on the light page. `tokens.spec.ts` checks the contrast pairs of both schemes.

## Accessibility attributes and text size

- **Three attributes on `<html>` change tokens, never a module** (none by default; the accessibility
  settings of `features/preferences` write them, and the `font-size` of `html`):
  `data-contrast='more'`, `data-links='underline'` and `data-motion='reduce'`.
  `prefers-contrast: more` and `prefers-reduced-motion: reduce` give the same result without the
  attribute.
- **Contrast:** the higher-contrast colours are declared once as `--color-<role>-more`; the media
  query and the attribute only map the roles to them. A role added to the palette is declared and
  mapped in both, and `tokens.spec.ts` checks its contrast (text 7:1, borders and the focus ring
  4.5:1, the subtle border 3:1).
- **Links:** a text link reads `--link-decoration`; a menu item, card or button that sets its own
  `text-decoration` is not a text link and stays as it is.
- **Text size is the `font-size` of `html`** (100, 112, 125%): sizes and lengths are `rem` tokens
  and Stylelint forbids `px` for `font-size` and `line-height`; `px` stays for hairlines (border,
  focus ring), shadows and `--radius-full`. Check a layout change at 125% and 390 px.

## Layout and states

- Mobile first: base rules are the narrowest layout, `@media (width >= ...)` adds width. The layout
  works from 320 px wide to desktop; check 390 px.
- A layout that must follow the text size queries a container in `rem` (`@container`): its `rem` is
  the root font size, so it scales with the setting, while a `@media` width does not.
- A grid track that holds content is `minmax(0, 1fr)`, never a bare `1fr` (its minimum is `auto`, so
  content widens the track); the scroll root reserves its scrollbar with `scrollbar-gutter: stable`,
  so a page with and a page without scroll are equally wide.
- States use selectors and attributes (`:hover`, `:focus-visible`, `:disabled`,
  `[aria-expanded="true"]`).
- **CSS nesting.** Modifiers, states, pseudo-classes and `@media` are nested in their selector with
  `&`: no top-level `.button[data-variant='primary']` and no top-level `@media` block that repeats
  selectors.
- Never remove a focus indicator without a visible replacement.
- **Forced colors (Windows high contrast) is checked for every component.** The browser swaps
  colours for system ones and drops `box-shadow`: a focus ring is an `outline`, never a shadow
  alone; a shape drawn only by a background gets `outline: var(--border-width) solid transparent` in
  a `@media (forced-colors: active)` block; a selected or active state takes
  `--color-selected-surface`, `--color-selected-text` and
  `forced-color-adjust: var(--selected-color-adjust)` (system `Highlight` and `HighlightText`, set
  once in the tokens; a child with its own colour sets `color: inherit` there); a colour that
  carries meaning (a status swatch) takes `forced-color-adjust: none` and an outline. Shared values
  live in the tokens, a module adds only its own block.
- **Motion goes through the tokens.** A transition names its properties, never `all`, and takes its
  duration and easing from `--duration-state` (hover, press, invalid: colours), `--duration-base`
  (layout, the theme fade) and `--ease-standard`; no literal time or easing in a module. Under
  `prefers-reduced-motion: reduce` and `data-motion='reduce'` `--motion-scale` is `0`, so every
  duration is `0ms` and a looping animation does not run: a module adds no `reduce` block of its
  own. A focus ring is not transitioned.
- **An overlay animates with CSS alone.** A `<dialog>` or popover takes its closed look
  (`opacity: 0`, `scale: var(--scale-enter)`) on the base rule, its open look on `[open]` /
  `:popover-open` with an `@starting-style` block for the first frame, and lists `display` and
  `overlay` with `allow-discrete` in its `transition`, so the exit is painted before it leaves the
  top layer. A popover grows from the side Floating UI put it on (`[data-placement^='top']` and the
  others set `transform-origin`). No `display` on the base rule of a `<dialog>`; a popover's
  `display` (`grid`, `flex`) only in its `:popover-open` rule, else it beats the browser's
  `display: none` and the closed list stays in the layout and takes clicks. No timers, no `reduce`
  block (the tokens do it). A component outside the top layer (the toast) takes the native `hidden`
  attribute as its closed state. One that must stay mounted for the exit drops its content on
  `transitionend`, or at once when `hasTransition` is false.
- **A floating panel stays in the window.** Its module caps the height by
  `--popover-available-height`, inside its own limit when it has one (`min()`), so a low window
  gives one scrollbar. Its Floating UI options take one of two helpers: `fitToWindow` after `flip`
  (the panel covers its anchor when it fits on neither side, and leaves the window with it), or
  `fitBesideAnchor` for a list the person types into (never over the field: the roomier side, held
  while the list fits there). A tooltip, a small label aside its anchor, takes neither.
- **A list row's motion is the `data-row-motion` attribute** (`enter`, `new`), styled once in
  `row-motion.css` of `ui`; a feature sets it from `useRowMotion` and never animates a row itself.
- The theme is written to the document only by `applyTheme`, which cross-fades with a view
  transition where the browser has one and motion is not reduced. A page change is the router's view
  transition of type `page`: only the content column has a `view-transition-name`, set under that
  type, so the root stays still.
- **Fonts come in through CSS** (`@import` in the app's stylesheet), not a JS import.
- Text for assistive technology only uses a visually-hidden class, not `display: none`.
