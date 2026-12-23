# MY-559: pictures in markdown, the web app

The API side: `2026-12-23-my-869-api-text-images.md`. A text holds `![name](atrium-file:<id>)`.

## Insert

Where: every markdown field (description of a task, new or existing; of a project, new or existing;
of a task template; a new and an edited comment). The description of a project becomes a markdown
field: a textarea with the edit and preview switch, `Enter` adds a line.

- A disabled or read-only field takes no picture.
- `Ctrl+V` of a picture and dropping picture files on the textarea. A clipboard that holds text too
  is pasted as text. A file that is not an image keeps the behavior of the window: dropped on the
  task window it becomes an attachment, a picture dropped on the field never does.
- Each picture takes a placeholder at the cursor (`![Uploading name…](atrium-upload:<key>)`, one
  line each), uploads with the purpose `text_image`, then the placeholder becomes
  `![name](atrium-file:<id>)`, wherever it stands by then. Typing goes on meanwhile; a placeholder
  the person removed takes no picture. A status line says that pictures are uploading.
- `[`, `]`, `` ` ``, `\`, `<`, `>` and line breaks of the file name become spaces in the alt text.
- A failure removes the placeholder and shows `name: reason` as an alert under the field, with the
  texts of `shared/upload` (type, size, network, storage, API). The next insert clears it.
- Closing the field's window aborts its uploads.
- The browser's undo works over an insert made while the field has the focus: after an upload it
  steps back to the placeholder first, then to the text before the insert. No upload stands behind a
  placeholder brought back this way, so it holds nothing.

## A placeholder is never saved

- Only a placeholder whose upload is running in that field holds the save. Any other one (brought
  back by undo, copied from another field or tab) is dropped from the text at the moment of saving,
  the field shows the text without it, and the rest is saved.
- A form (a new task, project, template, comment) does not submit a field with a running upload: the
  field shows «wait for the picture or remove its line».
- The description of an existing task saves nothing while an upload of it is running; the preview
  keeps the uploads running. It saves after the last one ends, when the person is no longer editing.
  Closing the task during an upload saves the typed text without the placeholder.
- A restored draft loses its placeholders.

## Show

Every markdown text, the preview of a field included.

- The links of all `atrium-file:` pictures of one text come by one request (by 100 for more), kept
  30 minutes and asked again while the text is on screen.
- While the link or the picture loads, a box holds its place. A picture that gets no link (deleted,
  no access), a broken one and a failed request show «Picture unavailable».
- A picture is at most the width of the text and 70% of the window height.
- A picture of any other address is not loaded: it is a link with the alt text (plain text inside
  another link, or without an address).
- `[text](atrium-file:<id>)` is plain text: the scheme works for pictures only.
- The list of projects shows the alt text in place of a picture of a description.
