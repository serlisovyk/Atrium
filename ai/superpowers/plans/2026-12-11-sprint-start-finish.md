# Starting and completing a sprint, the sprint board

**Goal:** MY-527 (after MY-526, Done). Behavior: the spec of the same name. API and
`packages/shared` are ready: no change there.

## Author's decisions

None for this issue; the issue text is the scope. Nothing is left to decide in this plan, so there
is no stop for approval.

## Choices made in this plan

- **The sprint scope of the board is the `sprint` search param of the `_project` layout** (`all`, or
  absent for the active sprint). The param already exists as the list filter and
  `parseTaskListSearch` already keeps it, so the schema needs no change. `useProjectView.changeView`
  drops it so that the two meanings never meet. The board reads the address through its own
  `useBoardSprintScope` (`getRouteApi` of the layout, as `projects` does): `board` does not import
  `task-list`.
- **The board query key carries the scope**: `API_QUERY_KEYS.projectBoard(slug, key, sprint?)`; the
  key without the argument stays the prefix that statuses and task mutations invalidate. The status
  move updates every cached board (`setQueriesData`) instead of one exact key, so the column order
  is right in both scopes; a cached board is patched only when it holds the task and the neighbours
  it moves between.
- **`features/sprints` stays free of tasks.** `StartSprintControl` and `CompleteSprintControl` live
  there with their forms and mutations; the count of unfinished tasks and the planned sprints arrive
  as props from the hosts (the board header, the backlog block). `countOpenTasks(tasks, statuses)`
  is a util of `sprints` over the shared types.
- **Start is two calls in one submit**: `PATCH` with only the changed goal and dates, then
  `POST .../start`, because the start endpoint takes no body. The start date field is pre-filled
  with today when the sprint has none, so the date the user sees is the date saved (the API would
  use today in UTC).
- **Complete navigates through the host**: `CompleteSprintControl` takes `onCompleted`; the board
  header changes the address to the backlog view, the backlog block passes nothing.
- **Board header** is `BoardSprintHeader` in `features/board` (switch, sprint info, complete button)
  and `BoardNoSprintHint` for the empty state; `BoardSprintBar` renders them above the columns. The
  done points are summed by a pure `getDonePoints(tasks, statuses)` util over the sprint's tasks
  from the full task list, because the board drops tasks closed more than 14 days ago.
- **Realtime**: the sprint events invalidate `projectTasks` (the list and every board: a start
  changes what the default board answers).

## Tasks (commits on the branch)

1. `docs:` this spec and plan, one commit, before any code.
2. `feat:` start a sprint: service and mutations, `StartSprintControl` with its form, the button and
   the disabled hint in the backlog block. Test first: service spec, backlog spec (disabled while
   another sprint is active, the dialog sends the changes and the start).
3. `feat:` complete a sprint: `countOpenTasks`, `CompleteSprintControl`, the button in the active
   backlog block. Test first: util spec, backlog spec (the count, the destination, the request).
4. `feat:` the sprint scope of the board: the key and the service param, `useBoardSprintScope`, the
   header with the switch, the sprint info and points, complete from the board with the jump to the
   backlog, the hint, the realtime refresh, `changeView` dropping the param. Test first: the scope
   in the address, the board request, the header, the hint, a start by another member.
5. `docs:` `README.md`, `ai/map/web/`.

Each `feat:` commit holds its own tests, written first and seen red.

## Verification

The checks of `AGENTS.md`, then by hand in the browser against my own API (port 3127, Postgres
15127, Redis 16127) and the web app on 5127: an admin starts «Sprint 1» (disabled start on «Sprint
2» meanwhile), moves a task on its board, completes it moving the open task into «Sprint 2», lands
on the backlog and sees it there; the switch and the address, the hint without an active sprint; a
member (can), a guest (no buttons); desktop and 390 px; keyboard and mouse; light and dark.
