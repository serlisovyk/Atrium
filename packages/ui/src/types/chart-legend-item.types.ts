import type { ChartTone } from './chart-tone.types'

export type ChartLegendShape = 'square' | 'line'

export interface ChartLegendItem {
  name: string
  tone: ChartTone
  shape: ChartLegendShape
  isDashed: boolean
}
