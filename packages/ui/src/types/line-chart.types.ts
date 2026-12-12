import type { ChartMarker } from './chart-marker.types'
import type { ChartSeries } from './chart-series.types'

export interface LineChartProps {
  label: string
  labels: readonly string[]
  series: readonly ChartSeries[]
  xAxisLabel: string
  yAxisLabel: string
  marker?: ChartMarker
}
