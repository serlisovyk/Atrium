import type { ChartBand, ChartPlot } from '@ui/types'

export function getChartBand(
  index: number,
  count: number,
  plot: ChartPlot,
): ChartBand {
  const width = count > 0 ? plot.width / count : 0

  const start = plot.left + index * width

  return { start, center: start + width / 2, width }
}
