# Attachments in the task dialog: plan

Spec: `../specs/2026-12-23-my-558-web-task-attachments.md`. Web only: the API and the schemas exist.

## Where it lives

- `features/tasks`: the block is one more part of the task dialog, like links and time. No new
  feature: it would have to reach back into `tasks`.
- The block, the upload queue, the drop target and the viewer are one lazy chunk, loaded by
  `TaskAttachmentsSection`; the service and the query keys stay with the rest of `tasks`.
- `shared/upload` exports `uploadFile`, `toUploadBody` and `getUploadErrorText`. The picture upload
  does not change.

## Pieces

| Piece               | Holds                                                                |
| ------------------- | -------------------------------------------------------------------- |
| service, queries    | list, add, remove; keys under the tasks of the project               |
| `createUploadQueue` | at most three jobs at once, each with its own abort signal           |
| upload hook         | rows of the uploads, refusals before sending, cancel, abort on close |
| drop hook           | listeners on the dialog, its backdrop included                       |
| viewer              | a `Dialog` over the task dialog, arrows between pictures             |
| card mark           | a paper clip and the number on the board card                        |

## Cache

- Own add and removal invalidate the tasks of the project (the list is under them) and "my tasks"
  (decision `events-invalidate-the-cache` is about foreign events).
- `attachment:added` and `attachment:removed` join the events of the project room, so the project
  page and "my tasks" invalidate as for a changed task.
- The list is fetched again shortly before its first link expires (decision
  `file-links-signed-by-the-hour`); a picture that fails to load fetches it at once.

## Order

1. The mark on the card.
2. The events.
3. The list, download, removal.
4. Uploading by the button.
5. Dropping on the dialog.
6. The viewer.
7. Docs.

## Verification

Vitest per step, test first; a real API, Postgres, Redis and storage of my own with headless Chrome
at 1280 and 390 px, both schemes, keyboard; axe there; `pnpm size` before and after; `pnpm verify`
and the Playwright scenarios.
