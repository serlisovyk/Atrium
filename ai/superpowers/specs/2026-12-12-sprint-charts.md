# Velocity and burndown charts

Spec for MY-529: the web side of the sprint charts (`2026-12-11-sprint-charts-api.md` is the API).
No change to `apps/api` or `packages/shared`. Only while the project has sprints switched on (the
«Беклог» view and the sprint board exist only then).

## Charts in `@atrium/ui`

`BarChart` (grouped bars, an optional dashed reference line) and `LineChart` (lines, gaps for
`null`, an optional vertical marker) take generic data: `labels`, `series` (`name`, `values`, a
`tone`, dashed or not), the two axis titles and a `label` that names the chart. Both draw their own
SVG at the width of their container (no chart library), with the colours from tokens in both themes.

- **Axes.** A y axis from 0 with whole-number ticks (about four), a title on each axis, x labels
  thinned so that they never overlap (the full label is in the tooltip). One category or one day is
  centred; no data draws the axes only; a chart of zeros has the ticks 0 and 1.
- **Legend** above the plot: a swatch (solid or dashed) and the name of each series and of the
  reference line.
- **Values** by hover and by keyboard: a column per label covers the plot; the columns are one tab
  stop (arrows, Home and End move between them) and show a tooltip with the label and a «name:
  value» row per series (`—` for `null`). The focus ring shows on the focused column.
- **Screen reader.** A visually hidden table with a caption (the chart `label`), a column per series
  and a row per label (a reference line is a footer row) holds the same numbers as the drawing.

## Velocity on the «Беклог» view

A block «Velocity» after the sprint blocks and the backlog, from `GET .../sprints/velocity`:

- Bars «На старті» and «Завершено» per completed sprint (up to the ten the API sends, oldest first)
  and a dashed line «Середнє за останні 3»: the mean of `completedPoints` of the last three, rounded
  to one decimal.
- Pending (a skeleton, announced by `aria-busy` and a hidden text, not a `status`), error with
  retry, and the empty text «Завершених спринтів ще немає» are shown inside the block.
- Under the chart a list of the same sprints, each a collapsed «Burndown» section of that sprint
  (below).

## Burndown

A section titled «Burndown» with a button (`aria-expanded`, a chevron) that opens a chart; closed,
it fetches nothing.

- **Sprint board.** With the sprint scope chosen and a sprint active, the section sits under the
  sprint header. It is closed by default; open or closed is remembered in the browser per workspace
  and project (a stored value that is not the expected one means closed; a blocked storage does not
  break the toggle).
- **Completed sprint.** In the velocity block, closed each time the page opens, not remembered.
- Data: `GET .../sprints/:id/burndown?timeZone=` with the browser time zone. Lines: «Залишилось»
  (remaining points), «Обсяг» (scope) and the dashed «Ідеальна лінія»; for an active sprint a
  vertical marker «Сьогодні» at today's day. The days after today (active) or after the completion
  day have no remaining and no scope: the lines stop. X labels are short dates of the sprint days.
- Pending, error with retry and no days (an API answer with none) are shown inside the open section.
  An empty sprint (no points) draws flat zero lines.
- Realtime: task events refresh an open burndown, sprint events refresh the velocity.

## Access and layout

Everyone who can open the project sees both, a guest and an archive included (the endpoints allow
them). From 320 px the charts shrink to the container width; the legend wraps, labels are thinned,
there is no horizontal scroll.

## Not in this change

The «Аналітика» page (MY-626), a velocity average setting, a burndown of a planned sprint, exporting
the charts.
