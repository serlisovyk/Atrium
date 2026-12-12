import type { ChartReference } from './chart-reference.types'
import type { ChartSeries } from './chart-series.types'

export interface ChartDataTableProps {
  label: string
  xAxisLabel: string
  labels: readonly string[]
  series: readonly ChartSeries[]
  reference?: ChartReference
}
