# Project analytics page

**Goal:** MY-626. Behavior is in `../specs/2026-12-14-my-626-project-analytics-page.md`. No change
to `apps/api`, `packages/shared` or `packages/ui`; the contract is `packages/shared/src/analytics`
(summary and workload).

**Decisions:** `own-svg-charts`, `own-components-and-css-modules`,
`queries-layer-and-api-query-keys`, `relative-imports-inside-a-feature`,
`errors-translated-by-code`.

## Author's answers (issue, 2026-12-14)

- **Entry:** a separate route `/workspaces/<slug>/projects/<KEY>/analytics` and an icon button in
  the project header next to the settings link; the project view switch does not change.
- **Period:** a choice of 4, 8 and 26 weeks (the `weeks` of the API), default 8, kept in the
  address.
- **Reuse** the velocity and burndown chart components that exist (`VelocityChart`, `BurndownChart`
  of `features/sprints`, drawn with the SVG charts of `packages/ui`); no new chart for them.
  Throughput reuses `BarChart`.

## Choices made in this plan

- **A feature `features/analytics`** with the service, queries, hooks, utils and components. It
  imports `features/sprints` (the two charts, through its `index.ts`), `features/tasks`
  (`formatEstimate`, `useEstimateUnits`) and `features/workspaces` (`useWorkspace`,
  `MANAGER_ROLES`), never the other way round. `features/projects` only links to the route (a
  `ProjectAnalyticsLink` by `ROUTES.PROJECT_ANALYTICS`), so there is no import cycle.
- **The route** `projects/$key/analytics.tsx` beside `settings.{-$section}.tsx`, with
  `validateSearch: parseAnalyticsSearch` (`weeks` is one of `ANALYTICS_PERIODS` = 4, 8, 26, else
  dropped; the default 8 is never written) and a `head` with `titles.analytics`. A page
  `pages/project-analytics-page` composes the header and `ProjectAnalytics`.
- **The header of the page** is the one of the settings page made generic: `ProjectSettingsHeader`
  becomes `ProjectSubpageHeader` with a `title` prop (the back link to the project is the same), so
  the two pages do not copy it.
- **Burndown always open:** `SprintBurndown` is the collapsible block of the board; the page uses
  its `BurndownChart` (exported from `features/sprints`) under its own `h2`. The only change to
  `features/sprints` is that export. `VelocityChart` is used as it is, with its list of collapsed
  per-sprint burndowns.
- **Workload** is a separate query enabled only for `MANAGER_ROLES` (an `owner` or an `admin`): a
  `member` and a `guest` never send the request that would answer `404`. It fails and retries on its
  own.
- **Query keys** `API_QUERY_KEYS.projectAnalytics` and `projectWorkload` sit under
  `projectTasks(slug, key)` (with `weeks` and the time zone), so the realtime invalidation of the
  task keys refreshes them. Routes `API_ROUTES.projectAnalytics` and `projectWorkload`.
  `placeholderData: keepPreviousData` keeps the numbers while the period changes.
- **The open card** is `byCategory` of `backlog`, `unstarted` and `started`
  (`OPEN_STATUS_CATEGORIES` of shared); the week card is the last `throughput` entry (the current
  week, as the API orders it). A util `toAnalyticsFigures` derives the numbers of the cards,
  `toThroughputChart` the labels and series; a bar of a distribution is a decorative `<progress>` of
  the count over the total, so it needs no util. `@atrium/shared` exports `ANALYTICS_WEEKS_DEFAULT`
  (exported from its root in this task); the periods 4, 8 and 26 are a UI choice and stay a constant
  of the feature.
- **Components** (`features/analytics`): `ProjectAnalytics` (switch, states),
  `AnalyticsPeriodSwitch`, `AnalyticsContent`, `AnalyticsCards`, `AnalyticsDistribution`,
  `AnalyticsThroughput`, `AnalyticsSprints`, `AnalyticsWorkload` (its query, states,
  `AnalyticsWorkloadTable`), `AnalyticsSkeleton`, `AnalyticsCard`. One piece per file, hooks
  `useProjectAnalytics`, `useAnalyticsSearch`, `useAnalyticsCards`, `useAnalyticsDistributions` and
  `useAnalyticsWorkload`. The workload table and the time report tables share `ScrollTable` of
  `@atrium/ui` (a focusable scroll region with a pinned first column), moved there from
  `features/time-report` in a `refactor:` commit of this task.
- **Locale keys:** `analytics.*` (`analytics.title` also names the header button) and
  `titles.analytics`.

## Changes

- `shared/config`: `ROUTES.PROJECT_ANALYTICS`, `API_ROUTES`, `API_QUERY_KEYS`.
- `features/analytics`: everything above, with `testing/` (fixtures of the summary and the workload,
  `stubAnalyticsApi` over `stubSprintsApi`).
- `features/projects`: `ProjectAnalyticsLink` in the tools of `ProjectScreen`,
  `ProjectSubpageHeader`.
- `features/sprints`: export `BurndownChart`.
- `app/routes`, `route-tree.gen.ts`, `pages/project-analytics-page`, `pages/project-settings-page`
  (the renamed header), both locales.

## Tests first

- Service: path, `weeks` and `tz` in the request, a payload that is not a summary is an error.
- Utils: the cards from a response (open tasks, week, durations, a `null` cycle), the distribution
  shares (zero total), the throughput labels, `parseAnalyticsSearch` (valid, unknown, string and
  number).
- The screen through the route: the cards show the numbers of the response; the period comes from
  the address and goes to the request, a click on a period changes the address and drops the param
  for 8; the workload table for an owner and an admin, none and no request for a member and a guest;
  an empty project shows «Ще немає задач»; a failed summary shows the error and a retry reloads; a
  failed workload does not hide the rest; sprints off shows no sprint section, sprints on without an
  active sprint shows the velocity only.
- The header: the analytics link is in the project header and opens the page; the settings page
  keeps its header.

## Docs

`ai/map/web/features/` (a file for analytics or the project views, split if over the limit),
`ai/map/web/app.md` routes line, `README.md` features line, in their own `docs:` commit after the
code.

## Verification

The repo checks; in the browser against an own API and throwaway containers, seeded with tasks,
sprints and time entries: desktop and 390 px, keyboard and mouse, both schemes, as an owner and as a
member (no workload table), the loading, empty and error states.
