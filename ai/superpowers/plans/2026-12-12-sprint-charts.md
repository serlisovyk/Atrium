# Velocity and burndown charts

**Goal:** MY-529: the velocity and burndown charts in the web app. Behavior is in
`../specs/2026-12-12-sprint-charts.md`.

**Decisions:** `own-components-and-css-modules`, `ui-package-built-like-shared`,
`queries-layer-and-api-query-keys`, `sprints-inside-the-project`, `events-invalidate-the-cache`.

## Author's answers (issue, 2026-12-07 and 2026-12-12)

1. The charts are own SVG, no chart library.
2. `BarChart` and `LineChart` live in `@atrium/ui` with generic props (series, labels, values): the
   «Аналітика» page (MY-626) reuses the bars for the weekly throughput.
3. The burndown block on the sprint board is closed by default; its state is remembered in the
   browser per project.

## Choices made in this plan

- **Width.** The SVG is drawn in pixels at the width of its container (`ResizeObserver`, a fixed
  fallback where there is none) instead of scaling a fixed `viewBox`: text keeps its size at 390 px
  and on a desktop. Heights and margins are constants of the package.
- **Tooltip and keyboard.** A column per label sits over the plot as HTML (the `Tooltip` of `ui`
  wraps each, with the new `top` placement), not SVG: the Popover API and Floating UI need an HTML
  anchor. The columns use a roving tab index, so a 100-day burndown is one tab stop.
- **Tones, not colours.** A series has a `tone` (`primary`, `secondary`, `muted`); the package maps
  it to tokens. Two new tokens, `--color-chart-primary` and `--color-chart-secondary`, are checked
  for 3:1 on every surface in `tokens.spec.ts`; `muted` is `--color-text-muted`. A series is never
  told apart by colour alone: the ideal line and the average are dashed, and every series has its
  name in the legend, the tooltip and the table.
- **Completed sprints.** The issue asks for a burndown "of a completed sprint" but no screen lists
  completed sprints. They are listed under the velocity chart, from the same response, each with a
  closed burndown section.
- **Query keys.** The burndown key is under `projectTasks` (a task event refreshes an open chart),
  the velocity key under `projectSprints` (a sprint start or complete refreshes it); both are
  invalidated by the existing events, no new subscription. The burndown request carries the browser
  time zone and the key carries it too.
- **Remembered state.** A small hook over `storage` (`shared/utils/local-storage`) with the key
  `atrium.burndown.<slug>.<key>`; no store: only the one section reads it.
- **No API or shared change.** The schemas of the answers already exist in `@atrium/shared`.

## Changes

- `packages/ui`: `BarChart`, `LineChart`, the internal parts (axes, legend, columns, data table),
  the helpers `getChartTicks` and `getLabelStep`, the hook `useElementWidth`, the chart tokens, the
  `top` tooltip placement.
- `apps/web`: `features/sprints` gets the service calls, `useVelocityQuery` and `useBurndownQuery`,
  `VelocityChart`, `SprintBurndown`, the helpers `getVelocityAverage` and `toBurndownChart`, the
  stub of the two endpoints; `Backlog` shows the velocity block, `BoardSprintBar` the burndown
  section; routes, query keys and both locales.
- Docs: `README.md`, `ai/map/web/features.md`, `ai/map/packages.md`.

## Commits (each with its test, written first and seen red)

1. `docs:` this plan and the spec.
2. `feat:` `BarChart` and `LineChart` in `@atrium/ui` (tokens, helpers, tests).
3. `feat:` the velocity chart on the backlog and the burndown of the active and the completed
   sprints, one commit: the completed sprints open their burndown from the velocity block, so the
   two share the service, the queries, the stub and the locales.
4. `docs:` README and maps.

## Verification

The six checks of `AGENTS.md`; by hand on my own API, database and web server: «Sprint 2» with a
burndown on the board and a velocity of three sprints on the backlog, desktop and 390 px, keyboard
and mouse, both themes; the loading, empty and error states.
