# Plan: the error of a date field is heard in a screen reader

Spec: `ai/superpowers/specs/2026-12-22-my-813-ui-date-field-error.md`.

## Changes

1. `DateField` (`packages/ui`): `role="combobox"` on the trigger, `aria-labelledby` names only the
   label (the text of the button stays the value), Arrow Down opens the calendar through the same
   function as a click (`useDateField`). Tests of `ui` and `web` find the field by `combobox`.
2. `eslint.config.js`: the exception `A11Y_DATE_TRIGGER_FILES` is removed. The decision
   `automatic-accessibility-checks` named it, so a new record replaces that one
   (`ai/decisions/README.md`).
3. `FileDropZone`: the name comes from the content, the title and the description, without
   `aria-labelledby`; `aria-describedby` holds only the error. Tests that find the zone by its exact
   name are updated.
4. The other components of `packages/ui` are checked for the same two mistakes, by reading and by
   axe on the showcase.

## Verification

- TDD in the component specs; `pnpm verify`, `pnpm size`, the Playwright scenarios.
- Headless Chrome on the showcase and the app: pixels before and after of every state (both schemes,
  desktop and 390 px), the accessibility tree, keyboard, mouse, axe with
  `label-content-name-mismatch` on.
