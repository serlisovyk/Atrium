import type { ChartReference } from './chart-reference.types'
import type { ChartSeries } from './chart-series.types'

export interface BarChartProps {
  label: string
  labels: readonly string[]
  series: readonly ChartSeries[]
  xAxisLabel: string
  yAxisLabel: string
  reference?: ChartReference
}
