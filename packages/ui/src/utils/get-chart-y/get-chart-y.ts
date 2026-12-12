import type { ChartPlot } from '@ui/types'

export function getChartY(value: number, max: number, plot: ChartPlot) {
  if (max <= 0) return plot.top + plot.height

  return plot.top + plot.height * (1 - value / max)
}
