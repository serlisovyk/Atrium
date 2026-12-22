# Deadline and estimate fields

Spec for MY-663: the screens use `DateField` for every date and `ComboboxField` for the estimate. No
change to `apps/api` or `packages/shared`.

## Deadline and dates

- The `date` field type of `shared/forms` renders `DateField` instead of the native date input. The
  value stays the `YYYY-MM-DD` string (empty: no date), so schemas, requests and the API are
  unchanged and no time zone enters the value.
- It serves every form that has a date: the create-task form and the task templates form of a task,
  the sprint forms (create, edit, start), the time entry forms.
- The calendar texts and the language come from shared keys (`forms.date.*`), the language is the
  current interface language.
- In the task dialog the deadline is a `DateField` saved at once on a pick, on «Завтра» and on
  «Очистити»: no blur needed.
- The deadline filter of the task list is a set of presets (overdue, this week, none), not a date
  input: it stays as it is.

## Estimate

- The `combobox` field type of `shared/forms` renders `ComboboxField`; the options of the field are
  its ready values.
- The estimate is a combobox with the values 15 min, 30 min, 1 h, 2 h, 3 h, 4 h, 6 h, 8 h, written
  with the units of the interface language (`15хв`, `1г`, `15m`, `1h`: the text `formatEstimate`
  shows). Focus opens the list with all of them.
- Own text is parsed as before (`parseEstimate`, step 15 minutes, at most the limit): `1г 45хв` is
  105 minutes, a preset `2г` is 120. The error shows under the field.
- The long hint under the field («Наприклад, 1г 30хв…») is gone in every form: the values show the
  format.
- It serves the create-task form, the task templates form and the task dialog. Points stay next to
  the estimate.

## Saving in the task dialog

Same rules as the other properties of the dialog:

- A deadline pick and a preset save at once (one request each, the cache is updated optimistically).
- Own text of the estimate saves when the focus leaves the field or on `Enter` (with the list closed
  or no value highlighted); `Escape` with the list closed drops the edit and the value is held while
  the field has the focus.
- An invalid estimate is not sent: the error stays under the field with the text kept.
- Nothing is sent when the value did not change.

## Not in this change

Redesign of the create-task dialog (MY-664), filters of the list (MY-667), any API or schema change.
