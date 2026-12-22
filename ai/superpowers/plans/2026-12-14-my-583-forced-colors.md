# Windows high contrast mode (forced colors)

**Goal:** MY-583. Under `@media (forced-colors: active)` the browser replaces colours with system
colours and drops `box-shadow`, so a boundary, a selected state or a swatch drawn only by a
background or a shadow disappears. Nothing changes outside that mode, so there is no spec: this plan
holds the manual check list. CSS only, in `packages/ui` and `apps/web`; no author decisions are
open.

**Decisions:** `own-components-and-css-modules` (no UI kit, tokens in `packages/ui`); the rule
"never remove a focus indicator without a visible replacement" in `ai/rules/css.md` stays.

## Findings (Chrome, forced colors emulated, light and dark)

- **Focus already works.** Every focus ring is an `outline` (the reset and each module): a Tab walk
  over `/dev/ui`, the board, my tasks, members, settings and the account found no stop without an
  `outline`.
- **Gone without a boundary:** `Badge`, `Avatar`, `AvatarStack` «+N», `Skeleton`, the `Spinner` arc,
  the chart and progress bars (`<progress>` fill, the time bar).
- **Gone with the background:** the colour of a status swatch, a label dot, a chart legend swatch.
- **Selected state invisible:** the current sidebar link and project link, the project settings
  link, the checked menu radio, the highlighted option of a combobox and a multi-select, a chosen
  date, an open `PopoverChip` or menu button, the checked `SegmentedSwitch` segment, the checked
  transfer-member option (all `--color-surface-sunken`).
- **Text backplate:** Chrome paints a canvas-coloured plate under text that sits on a forced
  `Highlight` background (white boxes behind the label). `forced-color-adjust: none` on the selected
  element removes it.

## Choices made in this plan

- **Selected state is a token pair, not a copy per module.** `--color-selected-surface` and
  `--color-selected-text` equal `--color-surface-sunken` and `--color-text` by default, so the
  normal look does not move; under forced colors they are `Highlight` and `HighlightText`.
  `--selected-color-adjust` is `auto` by default and `none` under forced colors; a selected rule
  sets `forced-color-adjust: var(--selected-color-adjust)` next to its two colours. A child with its
  own colour inside a selected item (a muted key, the accent check) sets `color: inherit` in a
  forced block.
- **A boundary drawn only by a background** gets `outline: var(--border-width) solid transparent`
  with a negative `outline-offset` in a forced block: the outline is repainted in a system colour
  and does not move the layout.
- **A colour that carries meaning** (status swatch, label dot, legend swatch) takes
  `forced-color-adjust: none`, and the swatches also an `outline` in `CanvasText` so they stay
  visible on any theme. A fill that is only a measure (`progress`, the time bar) takes `Highlight`.
- **Not changed:** the board column (it has no frame in the normal look either: its heading with the
  status dot and the bordered cards are the boundary); the status stripe of a board card (the column
  heading carries the status); chart SVG colours (Chrome keeps them).
- **Tests:** none: styling is not unit-tested and there are no snapshots; the check is the manual
  list below.
- **Docs:** one bullet in `ai/rules/css.md` (focus and states under forced colors);
  `ai/map/packages.md` line for the tokens.

## Tasks (commits)

1. `docs:` this plan.
2. `feat:` the selected tokens and `packages/ui` components (selected states, boundaries, swatches).
3. `feat:` the same in `apps/web` (sidebar, settings links, transfer option, swatch, progress bars).
4. `docs:` `ai/rules/css.md` and the map; the result of the manual list below.

## Manual check (Chrome, `forced-colors: active`, `/dev/ui` and the app)

Emulated with Playwright `forcedColors: 'active'` (`prefers-color-scheme` light and dark, widths
1280, 800 and 390). A Tab walk reads the computed `outline` of the focused element or of an ancestor
that has `:has(:focus-visible)`.

| Where                                                                                             | Result                                                                  |
| ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Tab walk: `/dev/ui` (121 stops), board, my tasks, members, settings, account                      | every stop has an outline                                               |
| `Button` (variants, disabled, link), `TextField`, `TextareaField`, `PasswordField`, `SelectField` | border, focus ring                                                      |
| `SegmentedSwitch`: checked, disabled, with icons                                                  | checked is `Highlight`; the disabled one is dimmed                      |
| `Menu`, `MenuItemRadio`, `PopoverChip`, `ComboboxField`, `MultiSelectField`, `DateField`          | open trigger and the active option are `Highlight`; today is underlined |
| `Dialog`, `ConfirmDialog`, `Toast`, `Tooltip`, `Card`                                             | border present                                                          |
| `Badge`, `Avatar`, `AvatarStack`, `Skeleton`, `Spinner`                                           | outline present; the spinner arc is `Highlight`                         |
| `LabelChip`, status swatch, chart legend                                                          | the colour stays, with an outline                                       |
| Sidebar: current link, current project, collapse and projects toggles                             | current is `Highlight`; the toggles are unchanged                       |
| Board: card, card focus, dragged card (placeholder and lifted), empty column                      | bordered; focus ring; dashed placeholder                                |
| Project settings links, analytics bars, time summary, task dialog                                 | current link `Highlight`; bars filled                                   |
| Without forced colors: board, settings, `/dev/ui` at 1280 and 390, light and dark                 | looks as before                                                         |
