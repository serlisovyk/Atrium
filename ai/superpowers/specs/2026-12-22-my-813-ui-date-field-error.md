# The error of a date field and the name of a drop zone in a screen reader

Plan: `ai/superpowers/plans/2026-12-22-my-813-ui-date-field-error.md`.

## Date field

The button that opens the calendar is a `combobox` whose popup is a dialog.

| Exposed     | Holds                                                                  |
| ----------- | ---------------------------------------------------------------------- |
| role        | `combobox`, `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls` |
| name        | the label alone                                                        |
| value       | the text of the button: the chosen date, else the placeholder          |
| description | the text described from outside, the hint, the error, in this order    |
| invalid     | true while there is an error; the error is also a `role="alert"`       |

Looks do not change in any state.

### Keyboard

- Enter and Space open the calendar with the focus on the chosen day, or today (as before).
- Arrow Down and Alt+Arrow Down on the closed field open it the same way (new, expected of a
  combobox). With Ctrl, Meta or Shift, and on a disabled field, they do nothing.
- Arrow Down on the field while the calendar is open does not close it.
- Escape closes it and returns the focus to the field (as before).

## File drop zone

- The name is the visible text: the title, then the description. It starts with the title.
- The description of the control is only the error, when there is one; the error is also a
  `role="alert"`. The description of the zone is not announced a second time.
- The error stays marked by `data-invalid` for the styles: `aria-invalid` is not allowed on a
  button.
- Looks, the pointer, the keyboard and dropping do not change.
