import type { ChartTone } from './chart-tone.types'

export interface ChartSeries {
  name: string
  values: readonly (number | null)[]
  tone: ChartTone
  isDashed?: boolean
}
