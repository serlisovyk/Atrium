# Upload of files in the web app and the avatar of an account

**Behavior change (web).** A person sets and removes their picture in the account, and it shows
wherever an avatar of a person is drawn. Uploading is one piece of `shared/` that knows nothing
about avatars.

## Uploading a file

A file goes to the storage in three steps (spec `2026-12-22-my-551-api-file-upload`): the API starts
an upload, the browser posts the form of the storage with the bytes, the API confirms it.

- Before anything is sent the type and the size are checked against the limits of the purpose
  (`packages/shared`).
- While it runs the upload reports its progress in percent of the bytes sent to the storage; the
  confirmation keeps it at 100.
- Cancel stops the step that runs, at any step: nothing is shown, the next file can be chosen, the
  same one too. Leaving the page does the same.
- The API token is never sent to the storage.

| Failure                                | Text                                             |
| -------------------------------------- | ------------------------------------------------ |
| a type the purpose does not take       | the type does not fit                            |
| over the size of the purpose           | the file is too large, with the limit            |
| an empty file or a name that fails     | the file is empty or its name is wrong           |
| no answer of the storage or of the API | no connection, try again                         |
| the storage answers an error           | the storage refused the file                     |
| the API answers an error               | the text of its code (`422` of the confirmation) |

## «Загальне» of the account

The avatar, the email and two actions.

- «Змінити» is a disclosure: it opens a drop zone for pictures (PNG, JPEG, WebP, up to 5 MiB) under
  the avatar and closes it again. A file that fits starts the upload at once.
- While it runs the zone shows the progress and ignores clicks and drops, «Скасувати» stops it and
  «Прибрати» is disabled.
- After success the zone closes, the focus is on «Змінити» and the new picture shows. An error stays
  in the zone, which stays open for another file.
- «Прибрати» is there only with a picture. It asks to confirm, then the initials are back and the
  focus is on «Змінити». A failure shows an alert and keeps the picture.

## Where the picture shows

The header, the account, the admin list of accounts, both audit logs, the members of a workspace and
the choice of a new owner, the guests of a project, the presence of a project, the comments of a
task, the cards of a board and the list of tasks. A task holds only the id of its assignee, so the
picture comes from the loaded members.

A link that fails or has expired leaves the initials; a new link is loaded again. After the change
the session, the account, everything under a workspace, the admin list and the account audit log are
refreshed without a reload. Pages of other people keep what they have until their next load.
