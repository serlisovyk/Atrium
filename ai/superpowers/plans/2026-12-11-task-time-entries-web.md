# Time in the task dialog

**Goal:** MY-532: the «Час» section of the task dialog: spent against the estimate with a progress
bar and the overrun, the list of entries, the add form with a free-form duration, edit and delete of
one's own, the live refresh. Behavior is in `../specs/2026-12-11-task-time-entries-web.md`; the API
is `2026-12-11-time-entries.md`. No change to `apps/api`; no schema is added to `packages/shared`
(the entry and event schemas exist).

**Decisions:** `time-is-kept-per-person-by-client-day`, `events-invalidate-the-cache`,
`queries-layer-and-api-query-keys`, `task-feed-resolves-ids-on-read`, `config-driven-forms`,
`hooks-return-ispending`, `errors-translated-by-code`.

## Author's answers

None specific to this issue: the issue text is the scope; nothing is left to decide in the plan.

## Choices made in this plan

- **Where:** inside `features/tasks`, like the feed and the comments. The section needs
  `formatEstimate`, `useEstimateUnits`, `getLocalDate`, `MINUTES_PER_HOUR` and `getTaskAccess` of
  the feature, and the dialog would import a separate feature that imports them back. The UI is a
  new `TaskTime` section with its own row and form components; the shared task form files are not
  touched.
- **Service and queries:** `TasksService` gets `timeEntries`, `createTimeEntry`, `updateTimeEntry`,
  `removeTimeEntry` (responses validated with the shared schemas); `tasks.queries.ts` gets
  `useTimeEntriesQuery` and three mutations. The key
  `API_QUERY_KEYS.taskTimeEntries(slug, key, number)` is
  `[...projectTasks, number, 'time-entries']`, the feed's precedent, so every task change refreshes
  it too. The mutations invalidate `projectTasks`: that refreshes the list and the task the dialog
  reads (the sums).
- **Realtime:** `useTaskTimeRealtime` subscribes to the three events through `useSocketEvents`, acts
  only on the open task and invalidates `projectTasks` (the entries sit under it). The project room
  is already joined.
- **Parser:** `parseDuration(input)` is a pure util next to `parseEstimate`; it returns
  `{ isValid: true, minutes }` or `{ isValid: false, code }` with a code of `FIELD_ERROR_CODE`. The
  form schema turns the text into field errors with the same `superRefine` as the estimate; the
  request is built by the hook with the parser again, not by a schema transform (the form's value
  type stays the text, the pattern of `estimate`). Decimal hours are rounded to the nearest minute:
  a time is a measurement, unlike an estimate.
- **Access:** `getTimeAccess(role, userId, task, isArchived)` returns `canLog`; `getTimeEntryAccess`
  adds the authorship (`canChange`: `canLog` and the author is the user). A guest who is no longer
  the assignee has no controls: the API would answer `403`.
- **Summary:** a pure `getTimeSummary(task)` gives the spent, the estimate, the percent (0 to 100)
  and the overrun in minutes. The subtasks line shows when the task is top-level and has subtasks
  (`subtaskProgress.total > 0`).
- **Date:** the date field is the `date` type of `Form`; its default is `getLocalDate()`.
- **Styles:** CSS Modules with the existing tokens only; the bar is a `div` with
  `role="progressbar"`, its fill width is a custom property set inline from the computed percent.
- **Tests:** a time-entries handler for `stubTasksApi` (`stubTimeEntries`, like `stubTaskFeed`), a
  fixture, and component specs through `renderRoute` on the task URL; the realtime spec uses
  `fakeSocket`.

## Tasks

Commits on `my-532-task-time-entries`; each with its tests written first and seen red.

1. **Docs.** This plan and the spec (`docs:`).
2. **Duration parser and time summary:** `parseDuration`, `getTimeSummary`, `getTimeAccess`, with
   their tests.
3. **Service, queries, keys, routes, the stub, the section:** summary, bar, overrun, the list with
   empty, pending and error states.
4. **The form:** add, validation errors, the guest and archive rules.
5. **Edit and delete** of one's own entries.
6. **Live:** `useTaskTimeRealtime`.
7. **Docs.** `README.md`, `ai/map/web/features.md` (`docs:`).

## Check

The commands under "Verification" in `AGENTS.md`; then by hand against a throwaway API: a member
logs `1h 30m` on a task estimated at 1 h and sees `1г 30хв` of `1г` with the overrun, the entry in
the list; a second tab shows it without a reload; edit and delete one's own; another person's entry
has no controls; a guest only on their own task; an archived project is read-only; the error cases
(`abc`, `0m`, `25h`); desktop and 390 px, keyboard and mouse, both themes.
