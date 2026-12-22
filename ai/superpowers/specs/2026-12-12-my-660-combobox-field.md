# Combobox field

Spec for MY-660: `ComboboxField` in `@atrium/ui`. No change to `apps/api`, `packages/shared` or any
screen: the estimate field of the task dialog switches to it in a later task (MY-663), the forms of
`shared/forms` stay as they are.

## The field

A label and a text input with an arrow; under it a list of ready values. It is controlled: `value`
is the text of the input and `onChange` gets the new text. It takes `label`, `hint`, `error`,
`disabled`, `placeholder` and the other props of the fields of the package (`isAutoFocus`,
`describedBy`, `className`, `inputRef`, `onBlur`).

- **Options.** `options` is a list of `{ value, label }`. The list shows `label`; choosing an option
  writes its `label` into the field. `value` of an option is only its key: the field knows nothing
  of what the text means (a duration, a size), that parsing belongs to the place that uses it, and
  so does the error of a text that does not parse (`error`).
- **Own text.** Without a choice the typed text stays as it is: it is the value, whether or not it
  is in the list.

## The list

- Focusing the field or clicking it opens the list with **all** the options, whatever the text is.
- Typing filters it: an option stays when its `label` contains the text, ignoring case. When nothing
  matches the list is hidden, with no «nothing found» row. Clearing the text shows all the options
  again.
- Choosing an option (click or `Enter`) writes its label, closes the list and keeps the focus in the
  input.
- The list closes on `Escape`, on a choice and when the focus leaves the field; typing or a click
  opens it again.
- It is placed under the input, above it when there is no room, and is as wide as the input.

## Keyboard (WAI-ARIA combobox with list autocomplete)

The focus stays in the input; the highlighted option is `aria-activedescendant`. No option is
highlighted until a key or the mouse moves to one.

| Key       | Does                                                                                                            |
| --------- | --------------------------------------------------------------------------------------------------------------- |
| ArrowDown | Opens the list when closed; moves the highlight down, from the last to the first                                |
| ArrowUp   | Moves the highlight up, from the first to the last                                                              |
| Enter     | Chooses the highlighted option; with none highlighted the text stays, the list closes and the form gets the key |
| Escape    | Closes the list (the key is not left to a dialog around it); with the list closed it is left to the browser     |

## Layout and states

From 320 px wide; the list never goes past the edge of the screen. `disabled` disables the input and
the list never opens. `error` and `hint` are tied to the input with `aria-describedby`, `error` also
sets `aria-invalid`. Both themes; the motion follows the tokens, so `prefers-reduced-motion` stills
it.

## Not in this change

Parsing of the text, the ready values of an estimate, grouping of options, a creating row, async
options, replacing the estimate input on the screens.
