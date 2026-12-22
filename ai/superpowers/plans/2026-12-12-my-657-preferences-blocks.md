# Language and theme as separate blocks

**Goal:** MY-657. Behavior is in `../specs/2026-12-12-my-657-preferences-blocks.md`.

**Decisions:** `own-components-and-css-modules`.

## Author's answers (issue, 2026-12-12)

1. Each block is a group with its own caption «Мова» / «Тема»; the caption is the accessible name of
   the group and the test finds the group by it.
2. The blocks are separated by space, without a line, like the neighbouring account sections.
3. The common line about saving on the account stays once, under both blocks.

## Choices made in this plan

- **One small component.** `PreferenceBlock` (`label`, `children`) renders a `role="group"` named by
  a visible caption (`aria-labelledby`); `LanguageSwitch` and `ThemeSwitch` stay as they are and
  `PreferencesSection` wraps each one. The caption reuses `preferences.language.label` and
  `preferences.theme.label`: no new locale keys. The switch keeps its own `radiogroup` name (it is
  in `@atrium/ui`, not touched here).
- **No extra hint per block**: the caption says what the switch is; the issue asked for a hint only
  "if needed".
- **Layout.** The blocks are a flex row that wraps whole blocks: one row when both switches fit, one
  under the other when they do not (the account has a sidebar, so the viewport width is no guide).
  The gap between blocks is larger than inside a block.

## Changes

- `apps/web/src/features/preferences/components`: new `preference-block`, `PreferencesSection` uses
  it and moves the hint below the blocks.
- Tests: `PreferencesSection` finds the groups «Мова» and «Тема», each holding its own switch.

## Verification

Repo checks; in the browser `/account` at desktop width and 390 px, keyboard and mouse, both
schemes.
