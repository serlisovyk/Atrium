import { CHART_EMPTY_VALUE } from '@ui/constants'
import type { ChartSeries } from '@ui/types'

export function toColumnRows(series: readonly ChartSeries[], index: number) {
  return series.map(({ name, values }) => ({
    name,
    value: values[index] ?? CHART_EMPTY_VALUE,
  }))
}
