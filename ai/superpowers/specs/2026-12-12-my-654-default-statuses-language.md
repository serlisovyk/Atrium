# Default statuses in the author's language

Spec for MY-654: `POST /api/v1/workspaces/{slug}/projects` without `copyStatusesFrom`.

## Behavior

- The new project gets the default statuses in the language of the account that makes the request
  (`users.language`, `uk` or `en`).
- English: «Backlog», «To do», «In progress», «Review», «Done», «Canceled».
- Ukrainian: «Беклог», «До виконання», «В роботі», «На перевірці», «Готово», «Скасовано».
- Both sets have the same categories, colors and order: `backlog` gray, `unstarted` blue, `started`
  yellow, `started` purple, `done` green, `canceled` red.
- The language is read when the project is created; a later change of the account language changes
  nothing.
- With `copyStatusesFrom` the statuses (and the labels) are copied from the source as before; the
  language is not used.
- Existing projects do not change.
- Request, response, status codes and errors of the endpoint are unchanged.
