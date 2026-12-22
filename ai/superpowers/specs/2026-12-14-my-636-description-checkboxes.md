# Checkboxes in the task description

Spec for MY-636: what a `- [ ]` item looks like and does in a task description and in other
markdown. The API does not change: the description is saved by the ordinary task `PATCH`.

## Rendering (every markdown text)

- The shared renderer reads GitHub-flavoured markdown: task list items, tables, strikethrough and
  autolinks (`https://example.com` and `www.` addresses become links, opened like every other link).
  Raw HTML is still shown as text.
- `- [ ] text` and `- [x] text` (also `*`, `+` and `1.` markers, `[X]`, and nested items) are a
  checkbox and the text. The checkbox is named by the text of its own item (not the nested items
  below it).
- A `- [ ]` inside a fenced code block, an inline code span or an indented code block is code, not a
  checkbox. `[ ]` in the middle of a line is text.
- Tables are drawn with borders and scroll sideways when wider than the column; struck text is
  struck.

## Toggling in the task description

- In the view mode of the description, a checkbox of a person who may change the task can be
  clicked, or focused with Tab and toggled with Space. Everyone else sees the same checkboxes with
  `disabled`. The right is the one that opens the edit switch (`access.canEdit`); an archived
  project has none.
- A toggle changes exactly one character of the markdown: the space or the `x` inside the brackets
  of that item. Neighbours stay as they are, also identical lines and nested items; nothing else in
  the text is reformatted.
- The checkbox flips at once. The description goes out in the ordinary task `PATCH`
  (`{ description }`); the history of the task shows a description change. On an error the checkbox
  goes back and the toast «Не вдалося зберегти зміни» appears.
- The item is toggled in the latest description the page knows (the task list in the query cache,
  which the realtime events keep fresh), not in the text the dialog opened with. When two people
  toggle at once, the last write wins. The web does not compare or retry.
- Focus stays on the checkbox after a toggle.
- While the description is being edited (edit mode) nothing is rendered as checkboxes: the textarea
  is the text.

## Comments and other texts

- A comment, a project description and any other text rendered by `Markdown` shows the checkboxes
  `disabled` (read-only): the state is shown, a click does nothing.

## Not in this task

- No «3/5» counter on the board card, the list or anywhere else.
- No new toolbar, no toggling in the create form preview.
