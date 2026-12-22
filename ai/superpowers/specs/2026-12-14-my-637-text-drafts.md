# Drafts of comments and descriptions

Spec for MY-637: the web side only; no change to `apps/api` or `packages/shared`. Applies to the
comment form under a task and to the description of an open task, never to the «Створити задачу»
dialog.

## What is kept

- The text of the comment field of a task and the text of its description while it is being edited
  and not yet saved.
- Kept in `localStorage` under `atrium.draft.<userId>.<taskId>.<comment|description>`: a draft
  belongs to one account and one task. The value is JSON with the text and the time of the last
  change.
- Written about 500 ms after the last keystroke, and at once when the task dialog closes. An empty
  text (and, for the description, a text equal to the saved one) is not a draft: the key is removed.

## Restoring

- Opening a task puts the draft into its field and shows «Відновлено чернетку» with a «Скасувати»
  button next to it. A restored description opens in the edit mode; a user who may not edit it gets
  no restore.
- «Скасувати» empties the comment field, or returns the description to the saved text and the view
  mode, removes the draft and the note.
- A draft is also removed when the comment is sent, when the description is saved, and when the
  description edit is discarded with Escape. A failed send or save keeps it.
- Closing the dialog, leaving the page or reloading the tab with text in the field asks nothing: the
  draft is already saved. Two tabs on one task: the last input wins.

## Clean-up

- At app start drafts older than 7 days are removed, and so is a stored value that is not a draft.
- Logging out (also «Вийти на всіх пристроях») removes every draft of every account on this browser.
- A blocked or full `localStorage` never breaks the field: nothing is kept and nothing is shown.
