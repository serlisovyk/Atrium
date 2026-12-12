import { describe, expect, test } from 'vitest'
import { CHART_HEIGHT, CHART_MARGIN } from '@ui/constants'
import { getChartPlot } from './get-chart-plot'

describe('getChartPlot', () => {
  test('leaves the margins around the plot', () => {
    expect(getChartPlot(500)).toEqual({
      left: CHART_MARGIN.left,
      top: CHART_MARGIN.top,
      width: 500 - CHART_MARGIN.left - CHART_MARGIN.right,
      height: CHART_HEIGHT - CHART_MARGIN.top - CHART_MARGIN.bottom,
    })
  })

  test('never has a negative width in a tiny container', () => {
    expect(getChartPlot(10).width).toBe(0)
  })
})
