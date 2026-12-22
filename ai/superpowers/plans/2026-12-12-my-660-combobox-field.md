# Combobox field

**Goal:** MY-660: one own field in `@atrium/ui` with ready values and free input. Behavior is in
`../specs/2026-12-12-my-660-combobox-field.md`.

**Decisions:** `own-components-and-css-modules` (no UI kit, no combobox library),
`ui-package-built-like-shared`, `config-driven-forms` (the field joins the forms later, MY-663).

## Author's answers (issue, 2026-12-12)

1. The component is `ComboboxField`.
2. The value is the string of the input. An option is `{ value, label }`: the list shows `label`, a
   choice writes its text into the field. Parsing (durations and the like) belongs to the place that
   uses the field.
3. The filter is «contains», ignoring case. No match: the list is hidden, no «nothing found» row.
4. The prop is `disabled` (as in `DateField` and `MultiSelectField`), not `isDisabled`.
5. Built like `MultiSelectField`: its own popover list, ARIA combobox.

## Choices made in this plan

- **Same shape as `MultiSelectField`.** A controlled field (`value`, `onChange`, `onBlur`,
  `inputRef` for react-hook-form's `Controller`, `disabled`, `isAutoFocus`, `describedBy`); the list
  is a `popover="manual"` placed by `usePopoverPlacement` with its own `LIST_OPTIONS` and animated
  by CSS alone; the logic is in `useComboboxField`; no manual memoization.
- **All options on focus, filter only after typing.** A text that is already in the field (an old
  value) must not hide the other options when the field gets the focus, so a `isFiltering` flag is
  set by typing and cleared when the list closes.
- **No default highlight.** The highlight starts at none, so `Enter` after typing keeps the own text
  instead of choosing the first match; the arrows set it.
- **The text of an option is the `label`** only: no `content` slot, no check mark; the option equal
  to the text is `aria-selected`.
- **Duplicated list placement options and the filter** instead of reaching into the folder of
  another component: each field owns its folder (as `date-field` does).

## Changes

- `packages/ui`: `components/combobox-field/` (`combobox-field.tsx` and its CSS module,
  `hooks/use-combobox-field`, `constants`, `utils/filter-options`), `types/combobox-field.types.ts`,
  the export in both indexes.
- Docs: the component list of `ai/map/packages.md`.

## Commits (each with its test, written first and seen red)

1. `docs:` this plan and the spec.
2. `feat:` `ComboboxField` (field, list, filter, keyboard, styles).
3. `docs:` the map.

## Verification

The six checks of `AGENTS.md`; by hand in the browser in a throwaway mount that is not committed:
options «15 хв, 30 хв, 1 г, 2 г, 4 г, 8 г», desktop and 390 px, mouse and keyboard, both themes.
