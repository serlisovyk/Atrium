# Links between tasks in the web app

**Goal:** MY-646. Behavior is in `../specs/2026-12-14-my-646-task-links-web.md`. Web only:
`apps/api`, `packages/shared` and `packages/ui` do not change.

**Decisions:** `tanstack-query-for-server-state`, `queries-layer-and-api-query-keys`,
`events-invalidate-the-cache`, `config-driven-forms`, `errors-translated-by-code`,
`task-feed-resolves-ids-on-read`.

## Author's answers (issue, 2026-12-14)

- The task to link is picked in a field with suggestions (`ComboboxField` of `packages/ui`): it
  searches the tasks of the current project by key or title through the existing task list query,
  and any key can be typed in by hand (a task of another project of the workspace; the API takes
  `taskKey`). Switching it to the global search (MY-606) is not part of this task.

## Choices made in this plan

- **Source of the options:** `useTasksQuery` of the project (already in the cache while the dialog
  is open); the combobox filters its options itself by the text, and the option label is
  `KEY Title`, so key and title both match. The field value is the text; the submit reads its first
  word as the key.
- **Directions:** the API stores `from blocks to`, `from duplicates to`. `blockedBy` and
  `duplicatedBy` are sent from the other task (`toLinkRequest` swaps the path task and the
  `taskKey`), so «Заблоковано задачею WEB-3» on `WEB-7` is
  `POST /workspaces/<slug>/projects/WEB/tasks/3/links { type: blocks, taskKey: WEB-7 }`. The path
  task is parsed from the key (`parseTaskKey`): the project key and the number.
- **Reading:** `GET .../tasks/:number` answers `{ task, links }`; a query `useTaskLinksQuery` keeps
  `links` under `API_QUERY_KEYS.taskLinks` = `[...projectTasks, number, 'links']`, so every `task:*`
  event of the project and every task mutation refreshes it, the same as the feed. No new socket
  subscription.
- **Mutations:** `useAddTaskLinkMutation` (awaited by the form: errors reach the field through
  `parseApiError`) and `useRemoveTaskLinkMutation`. Both are optimistic on the links query (cancel,
  save the previous, patch, restore on error); `meta.invalidates` is the project's tasks key, which
  refetches the links, the board and the list (`isBlocked`). The other project of a cross-project
  link is refreshed by its own refetch on the next mount (`staleTime` 0) and by the events of its
  room; not invalidated by the mutation.
- **Optimistic add:** a preview item (`{ id: 'pending-...', key, title, statusCategory }`) only when
  the target is in the project list and its status is known; for another project's key the item
  waits for the answer.
- **Access:** `getLinkAccess` (a util with the rules of `getTimeAccess`, not a field of
  `TaskAccess`): false for an archive; a guest only on a task assigned to them; otherwise true. A
  guest's target outside the project is rejected by the API and shown as the form alert.
- **Blocked mark:** `TaskBlockedMark` in `features/tasks` (exported through its index) is used by
  the board card and the list row and card, so there is one copy. Its hint is a static text: the
  response has only the `isBlocked` flag, not the blocking tasks; the issue asked for «кем» in the
  hint, which needs a contract change that is out of scope here (the author decided: the hint stays
  generic, no API change). It shows in a `Tooltip` on hover (no tab stop, as on `board-card-labels`)
  and as `VisuallyHidden` text for a screen reader; one `@media (width < 40rem)` rule leaves the
  icon only: the board card is as wide on a phone as on a desktop, so a container query cannot do
  it.
- **Feed:** a link event renders its sentence and, after it, a `TaskLink` to the other task
  (`parseTaskKey` of its `key`); `getFeedEventText` gives the sentence by `linkAdded` /
  `linkRemoved` with the group as context.

## Changes

- `shared/config`: the routes `projectTaskLinks`, `projectTaskLink`; the key `taskLinks`.
- `features/tasks`: the service methods; the queries and mutations; the utils `parseTaskKey`,
  `toLinkRequest`, `addTaskLink`, `removeTaskLink` (patch of the groups), `getLinkGroups`; the
  schema `taskLinkFormSchema`; the constants (group order, field array, defaults); the hooks
  `useTaskLinks`, `useAddTaskLink`, `useRemoveTaskLink`; the components `TaskLinks`,
  `TaskLinkGroup`, `TaskLinkItem`, `AddTaskLinkForm`, `TaskBlockedMark`; the feed row and the feed
  text; `testing/stub-task-links`.
- `features/board`, `features/task-list`: the mark in the card, the row and the list card.
- `uk` and `en` locales: `tasks.links.*`, `tasks.blocked.*`, `tasks.feed.events.link*`,
  `tasks.options.linkGroup.*`.
- Docs: `ai/map/web/features/tasks.md` and `views.md`, the README feature line.

## Tests first

The links section shows the groups of the answer; adding calls the API, shows the row and clears the
field; `422 LINK_CYCLE`, `422 SAME_TASK` and `409 ALREADY_LINKED` show at the field and the
optimistic row goes; adding by hand a key of another project; `blockedBy` posts from the other task;
remove is optimistic and rolls back on an error; no add form and no remove buttons for an archive
and for a guest on a foreign task; a card, a row and a list card with `isBlocked` show the mark,
without it do not; the feed shows a link event with a link; a foreign `task:updated` refreshes the
links; pure utils with their own specs.

## Verification

The repo checks; by hand in the browser against my own API on port 3646, a throwaway Postgres and
Redis, a second tab for real time, desktop and 390 px, keyboard only, the light and the dark scheme,
`422` and `409` at the field.
