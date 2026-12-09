# The task feed in the task dialog

**Goal:** MY-519: the task dialog shows the history and the comments of the task as one feed, with a comment form.
Behavior: the spec of the same name. Builds on MY-518 (the feed and comments endpoints) and MY-509 (the socket
hooks). No change to `apps/api`, `packages/shared` or `shared/realtime`.

**Decisions:** `task-feed-resolves-ids-on-read`, `events-invalidate-the-cache`, `react-markdown-single-renderer`,
`tanstack-query-for-server-state`, `queries-layer-and-api-query-keys`.

## Author's decisions (2026-12-09, final)

- Older entries at the top, newer at the bottom next to the form; «Показати раніші» at the top (an infinite
  query on the cursor, the pages reversed).
- The form is under the feed: textarea, «Перегляд» with the shared renderer, `Ctrl+Enter` sends.
- Relative time (`Intl.RelativeTimeFormat`, the interface language), the full date in a tooltip.
- Editing one's own comment in place with the same form; deleting through a confirm dialog; an owner and an admin
  delete any.
- Avatar: initials. `comment:*` and `task:updated` of the task invalidate its feed. Event texts for every kind
  that exists now; the labels line comes after MY-517 is merged.

Nothing is left to decide in the plan.

## Choices made in this plan

- **Where:** in `features/tasks`, not a new feature: the dialog owns it, and the event texts reuse the feature's
  `formatDueDate`, `formatEstimate` and priority names (a second feature would import `tasks` while `tasks`
  imports it).
- **Service and queries:** `TasksService` gets `feed`, `createComment`, `updateComment`, `removeComment`;
  `tasks.queries.ts` gets `useTaskFeedQuery` (`useInfiniteQuery`, `getNextPageParam: nextCursor`; it returns the
  items oldest first, `hasOlder`, `isFetchingOlder`, `loadOlder`) and the three comment mutations, each
  invalidating the feed key in its `meta`.
- **Key:** `API_QUERY_KEYS.taskFeed(slug, key, number)` is `[...projectTasks, number, 'feed']`, the board's
  precedent: an own task change (the update and move mutations invalidate `projectTasks`) and every `task:*`
  event of the project refresh the feed through the prefix, so a status change by someone else adds its row
  at once. The feed's own handler listens to `comment:*` of the task and, being exact, also to `task:updated` of it.
- **Realtime:** `useTaskFeedRealtime` (a hook of the feed) through `useSocketEvents`; the project room is already
  joined by `ProjectLayer` while the dialog is open.
- **Ctrl+Enter:** `Form` of `shared/forms` sends on `Ctrl` / `Cmd` + `Enter` inside a textarea. It is general: the
  description of the task saves the same way.
- **Form:** one `TaskCommentForm` over `Form` (`isResetOnSuccess` for a new comment, `onSuccess` and a cancel
  button for an edit); the schema takes `body` from `taskCommentRequestSchema`.
- **Time:** `formatRelativeTime(isoDate, language, now?)` picks the unit (second ... year) and formats with
  `numeric: 'auto'`, `style: 'short'`; the text is rendered once, no ticking.
- **Event text** has no grammatical gender, so no «Аня перенесла»: «Ada · змінено статус: ...». A pure function
  `getFeedEventText` returns the i18n key and values; the component translates.
- **Access:** `getCommentAccess(role, userId, comment, isArchived)` is a pure util next to `getTaskAccess`.
- **Tests:** a feed handler in `stubTasksApi` (`feed`, `comments` routes, newest first, cursor pages); component
  specs through `renderRoute` on the task URL.

## Tasks

Commits on `my-519-task-feed-dialog`; each with its tests written first and seen red.

1. **Docs.** This plan and the spec (`docs:`).
2. **Ctrl+Enter** in `Form`.
3. **Service, queries and the feed.** Routes, keys, service, `useTaskFeedQuery`, the stub, the feed in the dialog
   with events and plain comments, relative time, event texts in both locales, «Показати раніші».
4. **Comments.** The form, send, edit in place, delete with confirmation, access, the archive.
5. **Live.** `useTaskFeedRealtime`.
6. **Docs.** `ai/map/web.md`, README, the decision record's comment line (`docs:`).

## Check

The commands under "Verification" in `AGENTS.md`; then by hand against a throwaway API: two users, a task with a
status change, an assignee change and comments; a comment posted through the API shows by itself; «Показати
раніші»; send with `Ctrl+Enter`; Preview; edit own; no edit on another's; an owner deletes another's with the
confirmation; an archived project has no form; at desktop and 390 px, keyboard and mouse, both themes.
