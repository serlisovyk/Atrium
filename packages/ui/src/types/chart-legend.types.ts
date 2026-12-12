import type { ChartLegendItem } from './chart-legend-item.types'

export interface ChartLegendProps {
  label: string
  items: readonly ChartLegendItem[]
}
