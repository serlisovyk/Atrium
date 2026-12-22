# Deadline and estimate fields

**Goal:** MY-663: dates through `DateField`, estimate through `ComboboxField` on every screen.
Behavior is in `../specs/2026-12-12-my-663-deadline-estimate-fields.md`.

**Decisions:** `config-driven-forms` (field types live in `shared/forms`, a feature never renders
its own inputs), `own-components-and-css-modules`.

## Author's answers (issue, 2026-12-12)

1. `shared/forms`: the `date` type renders `DateField`, a new `combobox` type with options renders
   `ComboboxField`; the calendar texts come from shared locale keys.
2. Ready estimates: 15 min, 30 min, 1 h, 2 h, 3 h, 4 h, 6 h, 8 h. The hint «Наприклад, 1г 30хв…» is
   removed.
3. The deadline filter of the list: if it took a date, `DateField`; presets stay untouched (filters
   are MY-667). It is a set of presets, so it is not touched.
4. Task dialog: a date and a preset save at once; own estimate text on blur or `Enter`, like the
   text fields of MY-662.

## Choices made in this plan

- **`DateFormField` and `ComboboxFormField`** in `shared/forms/components`, beside
  `MultiSelectFormField`: both are controlled fields, so they bind through `useController` and
  `FormField` only picks one by `type`. A hook `useDateFieldLabels` gives the labels and the locale.
- **Option texts are the `formatEstimate` text** (`2г`, `1г 30хв`), not `2 г`: it is what the field
  shows after a save, so a chosen preset and a reloaded value look the same. `buildEstimateField`
  takes the units (as the form values already do) and builds `ESTIMATE_PRESET_MINUTES` into text
  options, so the builders of the create form, the task fields and the template form pass them.
- **`ComboboxField` gets `onChoose` and `onKeyDown`.** The dialog must save a preset at once but own
  text only on blur, and `onChange` alone cannot tell a choice from typing (typing `1г` on the way
  to `1г 45хв` would save 60). `onChoose(option)` fires on a choice; `onKeyDown` gets the keys the
  field leaves unhandled (`Enter` with nothing highlighted, `Escape` with the list closed), so the
  dialog commits and discards as it does for text fields. Both optional, no change for other users.
- **Dialog properties:** `TaskProperty` picks `TaskDateProperty` (`select` on pick, `commit` on
  blur) or `TaskComboboxProperty` (`select` on a choice, `commit` on blur and `Enter`, discard on
  `Escape`) beside the select and text ones; they share `useTaskField`.
- **Existing specs that typed into the native input** are rewritten to the calendar and the list:
  they are part of the change.

## Changes

- `packages/ui`: `ComboboxField` `onChoose`, `onKeyDown`.
- `apps/web`: `shared/forms` (`FormFieldType`, `FormField`, `DateFormField`, `ComboboxFormField`,
  `useDateFieldLabels`), the `forms.date.*` keys (uk, en), `features/tasks` (`buildEstimateField`,
  `ESTIMATE_PRESET_MINUTES`, the builders, `TaskDateProperty`, `TaskComboboxProperty`, the removed
  hint key), `features/task-templates` (builder), their specs.
- Docs: the component line of `ai/map/packages.md`, `ai/rules/react/forms-and-ui-state.md` (field
  types), the map of tasks.

## Commits (each with its test, written first and seen red)

1. `docs:` this plan and the spec.
2. `feat:` `onChoose` and `onKeyDown` of `ComboboxField`.
3. `feat:` the date and the combobox field types of the forms: sprint, create and template forms use
   the calendar.
4. `feat:` the estimate with ready values in the forms and the task dialog, the deadline in the
   dialog, the hint removed.

## Verification

The checks of `AGENTS.md`, tests per package; by hand in the browser: deadline by calendar and
«Завтра», estimate presets and own text, create task, sprint form, templates; desktop and 390 px,
keyboard and mouse, both themes.
