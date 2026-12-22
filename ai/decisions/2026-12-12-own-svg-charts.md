# Charts are our own SVG components in `packages/ui`, without a chart library

Date: 2026-12-12 · Status: accepted

## Context

The sprint charts (velocity, burndown) and the project analytics (throughput) need bar and line
charts. A chart library gives them at once, but brings its own theming, tooltip and markup, and a
dependency for a handful of simple shapes.

## Decision

- `BarChart` and `LineChart` are drawn as SVG by `packages/ui`, with props that know no feature:
  labels, series (name, values, tone), axis titles, an optional reference line or marker. A feature
  maps its data to them.
- The colours are tokens (`--color-chart-primary`, `--color-chart-secondary`) checked for contrast
  in both themes; a series is never told apart by colour alone (dashes, a legend, a tooltip, a
  table).
- Every chart carries its numbers twice, as a drawing and as a visually hidden table, and gives its
  values by hover and by keyboard.

## Consequences

- A new chart kind (a pie, an area) is a new component of the package, not a library import.
- The chart is drawn at the pixel width of its container, so the code measures it
  (`ResizeObserver`).

## Rejected

- A chart library (Recharts, Chart.js, visx): theming through our tokens, the accessible table and
  the keyboard tooltip would be rebuilt around it, for shapes that are a few lines of SVG.
