# Admin: the background jobs screen

**Goal:** MY-570. A `/admin/jobs` page for the server admin: the schedule, the next and the last run
and the last error of each job, and a «run now» button. It reads `GET /admin/jobs` and calls
`POST /admin/jobs/:name/run` (MY-569).

**Decisions:** none new. It follows `queries-layer-and-api-query-keys`,
`tanstack-query-for-server-state` and `own-components-and-css-modules`. No spec: the behavior is
small and listed here and in the tests.

## Author's answers (issue, 2026-12-16)

1. A tab `/admin/jobs` beside «Користувачі» and «Журнал» in the account sidebar of the server admin,
   built like the users screen.
2. `POST .../run` answers `202` and only queues the job. After a run the list is refetched every 2 s
   until the job's last run or last error changes, for at most one minute; then the row says «ще
   виконується» with an «Оновити» button. `409` says «вже виконується».

## Design

- **Routes and keys:** `ROUTES.ADMIN_JOBS`, `API_ROUTES.ADMIN_JOBS` and `adminJobRun(name)`,
  `API_QUERY_KEYS.ADMIN_JOBS`; the route `_account/admin/jobs` with `requireServerAdmin` (a
  non-admin gets not-found and no request), the page `AdminJobsPage`, an entry in `ADMIN_LINKS`
  (shown only to the server admin, like the other two), the page title.
- **`features/admin`:** `adminService.listJobs` / `runJob` over the schemas of `@atrium/shared`;
  `useAdminJobsQuery(isPolling)` (`refetchInterval` 2000 while polling, else off) and
  `useRunJobMutation`.
- **Watching a run:** `useAdminJobRuns` (screen level) keeps, per job name, the signature of its
  last run and error at the click and a stale flag. A row is running while its signature is the same
  and the minute has not passed; a changed signature drops the entry; a timer marks it stale after a
  minute. Polling is on while any entry is running. `useAdminJobs` joins the query and the watch.
- **A row (`AdminJobItem`):** the human name (`admin.jobs.names.<name>`, the raw name when unknown)
  and the raw name, the schedule in words (`formatJobSchedule`: `0 3 * * *` is «щоночі о 03:00 UTC»,
  any other pattern is shown as is), the next run, the last run (time, duration through `Intl`, the
  `summary`), a status badge (done, failed, not run yet). A failure newer than the last run shows
  its message in the row, not in a tooltip, so it works on touch and for a screen reader.
- **Run:** the button opens `ConfirmDialog`; the confirm calls the mutation and the row starts
  watching. While running the button is disabled and a `Spinner` says «Виконується». `409`
  (`CONFLICT`) shows «Вже виконується» and watches the job too; another failure shows a generic
  alert. A stale row shows «Ще виконується» and «Оновити» (a refetch).
- **States:** `SkeletonList` while loading, a text when there are no jobs, `LoadError` with a retry.
- **Texts:** `admin.jobs.*`, `shell.nav.adminJobs`, `titles.adminJobs` in `uk` and `en`.
- **Tests support:** `stubAdminApi` gets the jobs list, the run route (`202`, or `409`) and
  `setJobs` to play the worker finishing.

## Steps (each is a commit)

1. `docs:` this plan.
2. `feat:` the route, the keys, the page, the sidebar entry, the service and the query: the list
   with its states, the schedule, the times and the error message, with the specs.
3. `feat:` the run: confirm dialog, mutation, polling for a minute, `409`, the stale row with
   «Оновити», with the specs.
4. `docs:` README, the maps, the plans index.

## Tests (written first, seen red)

- `adminService`: the paths and methods, a payload that fails its schema.
- `formatJobSchedule`, `formatDuration`.
- The screen: a row per job with name, schedule, next and last run and summary; an error row shows
  its message; loading, empty and error states; the button asks for confirmation, calls the run and
  the row shows the new result after the poll; `409` shows «вже виконується»; after a minute without
  a change the poll stops and «Оновити» refetches.
- The page: the admin sees it under one `h1`, another account gets not-found and no request, a
  signed-out visitor goes to login, the sidebar has the entry only for the admin; the page title.

## Verification

- The checks of `AGENTS.md`; `pnpm size` after the build.
- By hand against a throwaway API (own ports and containers): the admin sees the jobs, runs one,
  sees the spinner and the result; a second run while queued shows «вже виконується»; another
  account has no tab and no page; desktop and 390 px, keyboard and mouse, light and dark.
