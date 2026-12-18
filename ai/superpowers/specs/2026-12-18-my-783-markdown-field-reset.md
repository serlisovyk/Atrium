# A form returns to its initial state after a reset

**Behavior change (web).** When a form with `isResetOnSuccess` is sent successfully, every field
goes back to its initial state, not only its value. A markdown field that was in «Перегляд» when the
comment was sent is again in «Редагувати» with an empty, visible text area; before, it stayed in
the preview with the old text. Errors and the rest of the form behave as before: a failed request
resets nothing and keeps the field in the mode the member chose. A form without `isResetOnSuccess`
is not touched. After the reset the focus stays where it was before the send, if it was in a field.
