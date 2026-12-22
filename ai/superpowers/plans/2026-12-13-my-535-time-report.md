# Time report of a sprint and of a period

**Goal:** MY-535. Behavior is in `../specs/2026-12-13-my-535-time-report.md`. The API (MY-534) and
its schemas are done and are not changed.

**Decisions:** `own-components-and-css-modules`, `queries-layer-and-api-query-keys`,
`time-is-kept-per-person-by-client-day`, `sprints-inside-the-project`, `tanstack-router`.

## The author's answers (issue, 2026-12-13, final)

- The period is two date fields «з» and «по» (the date field of `@atrium/ui`), both in the address.
  The default is the dates of the sprint; for a project without sprints, the last 30 days.
- No open questions are left, so the work goes from this commit straight to the code.

## Choices made in this plan

- **A fourth project view, `time`,** in `PROJECT_VIEW` and `SEARCH_VIEWS`; `ProjectViewSwitch` shows
  it always, the `_project` route search gets `from` and `to` (`parseTaskListSearch` keeps a pair
  only when `timeReportQuerySchema` accepts it) and `changeView` drops them with `sprint`. The tab
  title is `titles.time`.
- **One new feature, `features/time-report`,** exporting `TimeReport` (the tab body);
  `ProjectScreen` renders it. It reads the route search through `getRouteApi` like the board's
  sprint scope. The sprints come from `useSprintsQuery`, the duration is `formatEstimate` with
  `useEstimateUnits`, the task link is `TaskLink` of `features/tasks`; none is copied.
- **Which report.** `resolveTimeReportScope(search, sprints)` returns the sprint to report or
  `null`: a custom pair or `sprint=none` gives `null`; else the chosen sprint if it is active or
  completed, else the active one, else the completed one with the highest number. `null` means the
  period report of `getDefaultPeriod(today)` or of the address.
- **Contract gap.** The report has no task count per person, so the people table shows time and the
  team row, not the count the issue lists. It would need a field in the API; it is reported to the
  author, not invented here.
- **Service and queries.** `timeReportService` (`sprint`, `period`) over
  `API_ROUTES.projectSprintTimeReport` and `projectTimeReport`; `useSprintTimeReportQuery` and
  `useTimeReportQuery`; the keys sit under `projectTasks`, so task and time mutations refresh them,
  as the burndown's does.
- **Dates.** `shiftDay(day, offset)` (UTC arithmetic on `YYYY-MM-DD`) and
  `adjustTimeReportPeriod(period, changed)` keep a pair valid when one end moves;
  `TIME_REPORT_DAYS_MAX` joins the `@atrium/shared` root exports for it. Today is `getLocalDate` of
  `features/tasks`.
- **Components.** `TimeReport` (state, skeleton, error, the two sections), `TimeReportFilters`
  (select and two `DateField`s through `useDateFieldLabels`), `TimeReportPeople`, `TimeReportTasks`
  with `TimeReportTaskRow` and `TimeReportDifference`, `TimeReportTable` (the focusable scroll
  region, the table and the pinned first column).
- **The switch on a phone:** four options widened the page, so `SegmentedSwitch` takes
  `minmax(0, 1fr)` columns and, below 30rem, no icons and a narrow padding.
- **Overrun without colour:** the sign, an icon and a hidden word; the colour is only an addition.

## Changes

- `shared/constants`, `shared/config` (routes, keys), the locales, `packages/shared` root export.
- `packages/ui` (`SegmentedSwitch` on a phone), `features/task-list` (view, search, switch),
  `features/projects` (`ProjectScreen`), the route head.
- `features/time-report` (service, queries, utils, hooks, components, `testing/` stub and fixtures).
- Tests first: `parseTaskListSearch` and the switch, the service, `resolveTimeReportScope`,
  `adjustTimeReportPeriod`, `getDefaultPeriod`, the tab (admin sees everyone, a member only
  themselves, empty state, error, loading, the address, overrun, links).
- Docs: `ai/map/web/features/views.md`, the routes line of `ai/map/web/app.md`, `README.md`, the
  spec index and plan index.

## Verification

Repo checks; in the browser with the demo data at 1280 and 390 px, light and dark: an admin opens
«Час» of a sprint and sees every member and the total, a member only themselves and the total; the
dates change the address; the keyboard reaches the tables.
