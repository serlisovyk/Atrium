import type { ChartPlot } from '@ui/types'
import { CHART_HEIGHT, CHART_MARGIN } from '@ui/constants'

export function getChartPlot(width: number): ChartPlot {
  const { top, right, bottom, left } = CHART_MARGIN

  return {
    left,
    top,
    width: Math.max(0, width - left - right),
    height: CHART_HEIGHT - top - bottom,
  }
}
