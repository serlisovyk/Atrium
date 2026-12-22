# First steps in a new workspace

Spec for MY-640: a card on the overview page that tells a person where to start, with a one-click
sample project from `2026-12-16-my-639-sample-project.md`.

## The card

- It sits on the overview page (`/workspaces/<slug>`) above the members and the aside blocks, titled
  «Перші кроки» (en: «First steps»), for `owner`, `admin` and `member`. A `guest` never sees it.
- It has three steps, each a link to the place where it is done, in this order:
  1. «Створити проєкт» (en: «Create a project»): done when the workspace has any project, an
     archived one too; the link opens the projects page.
  2. «Створити задачу» (en: «Create a task»): done when any project has a task outside the trash
     (`taskCount > 0` in the projects list); the link opens the first project, or the projects page
     when there is none.
  3. «Запросити учасника» (en: «Invite a member»): done when someone besides the person is a member,
     or an invite exists; the link opens the members page.
- A step is ticked by the data, never by a click: a done step shows a check mark and reads as done
  to assistive technology («виконано», en: «done»), an open one an empty circle. The data refreshes
  with the workspace events like every other query.
- The card shows nothing until the projects, the members and the invites are loaded, and nothing
  when one of them failed: it is a hint, the blocks below show their own errors. It disappears when
  all three steps are done, and comes back if a step stops being done (the only project is deleted).

## Hiding

- «Приховати» (en: «Hide») in the card's footer hides it for this person in this workspace. The
  choice is kept in `localStorage` under `atrium.onboarding.<userId>.<workspaceId>` and survives a
  reload; another person, another workspace or another browser is not affected. Sign-out removes
  every such key, like the drafts. The privacy page names the key.
- A hidden card asks for no data.

## The projects list carries the task count

- `GET /workspaces/<slug>/projects` gives every project a `taskCount`: the number of its tasks with
  `deletedAt` null (subtasks included, the trash and other workspaces never counted). It is one
  query with a filtered relation count, not a count per project.
- Only the list has it (`projectListItemSchema` extends `projectSchema`). The single-project,
  create, update, archive, restore and sample answers, the realtime payloads and the search results
  keep `projectSchema`: they do not need the count and a count per answer would be an extra query
  for nothing.
- The list is refetched on every visit to the overview page (stale time zero), so a task made or
  trashed on a board shows in the card at the next visit; the card never loads a task list.

## The sample project

- «Створити приклад проєкту» (en: «Create a sample project») is in the footer for `owner` and
  `admin` only. It calls `POST /workspaces/<slug>/projects/sample`; while the request runs the
  button is disabled; on success the page opens the board of the new project (`/projects/<KEY>`).
- `409 SAMPLE_KEYS_EXHAUSTED` shows a toast «Усі ключі прикладу вже зайняті. Видаліть один із
  прикладів і спробуйте ще раз.» (en: «All the sample keys are taken. Delete one of the samples and
  try again.»); any other failure shows «Не вдалося створити приклад проєкту. Спробуйте ще раз.»
  (en: «Could not create the sample project. Try again.»). The page stays where it is.
- The button does not hide the card: the card goes by itself once the sample gives the project and
  the tasks.

## Layout

- The card is the `Card` of `@atrium/ui`; the steps are a list inside it. On a phone the steps and
  the footer buttons stack; the layout holds from 320 px and at 125% text size.
