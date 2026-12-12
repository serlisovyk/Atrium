import type { ChartPlot } from './chart-plot.types'
import type { ChartSeries } from './chart-series.types'

export interface ChartColumnsProps {
  plot: ChartPlot
  labels: readonly string[]
  series: readonly ChartSeries[]
}
