# Attachments in the task dialog

**Behavior change (web).** A file can be added to a task, seen, downloaded and removed. The API:
`2026-12-22-my-538-api-task-attachments`.

## The block «Вкладення»

Under the description, before the subtasks.

- A row per attachment: the preview of a picture or an icon by type, the name (cut with an ellipsis
  on a wide screen and wrapped on a narrow one, whole in the tooltip and for a screen reader), the
  size, who added it («Видалений користувач» for nobody) and when.
- A file has «Завантажити»; a picture has «Відкрити оригінал», which opens it in a new tab (the
  storage serves a picture inline, and a saved one keeps its name).
- Removal asks for a confirmation. Offered to the person who added the file and to every role but a
  guest; never in an archived project. The focus then goes to the heading of the block.
- No attachments: a line of text. Loading: a skeleton. A failed load: an error with a retry.

## Adding

Everyone who may comment, guests included; not in an archived project.

- The button «Додати файли» takes several files. Files dropped anywhere on the dialog do the same.
- At most three uploads at once, the others wait. Each has its own progress, its own error, and is
  cancelled or dismissed on its own.
- A file of a wrong type or over 25 MB is refused before anything is sent; the others of the same
  choice go on.
- A file over the twentieth of the task is refused with the text of the limit, the waiting and the
  running uploads counted.
- A type the browser leaves empty or names in its own way (`.zip`, `.csv`, `.md`, `.rar` on Windows)
  is declared by the extension; the API still checks the content.
- Closing the dialog, or opening another task in it, cancels the uploads, as the picture upload
  does.

## Dropping

- While files are dragged over the dialog, an overlay says to let go. Text and elements of the page
  are not files.
- A drop never closes the dialog and never opens the file in the tab, beside the block or on the
  backdrop too. Without the right to add, and while another dialog is on top, the cursor says the
  drop is refused and nothing on screen changes.

## The viewer

- A click on a preview opens the picture large in a dialog over the task, with the name, the counter
  «2 з 5» and «Відкрити оригінал».
- Previous and next buttons and the left and right arrow keys walk the pictures of the task, round
  the ends.
- Escape closes only the viewer; the focus returns to the preview it was opened from.
- Until a picture has loaded, a loading state is shown in its place; the previous picture never
  stays under the new name.
- A picture that fails is not shown and the list is fetched again, with a loading state meanwhile.
  If it still cannot be shown: «Не вдалося показати картинку» and a retry, which fetches the list
  and tries the image again. «Відкрити оригінал» stays.
- A preview that fails turns into the icon and asks for the list once.

## The card on the board

A paper clip with the number when the task has at least one attachment; a screen reader hears «3
вкладення».

## Other people

`attachment:added` and `attachment:removed` refresh the list and the counts without a reload.
