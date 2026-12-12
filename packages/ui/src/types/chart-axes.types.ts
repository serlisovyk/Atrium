import type { ChartPlot } from './chart-plot.types'

export interface ChartAxesProps {
  plot: ChartPlot
  ticks: readonly number[]
  labels: readonly string[]
  xAxisLabel: string
  yAxisLabel: string
}
