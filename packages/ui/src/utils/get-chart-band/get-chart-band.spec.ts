import { describe, expect, test } from 'vitest'
import { getChartBand } from './get-chart-band'

const PLOT = { left: 50, top: 10, width: 300, height: 100 }

describe('getChartBand', () => {
  test('splits the plot into equal bands', () => {
    expect(getChartBand(0, 3, PLOT)).toEqual({ start: 50, center: 100, width: 100 })
    expect(getChartBand(2, 3, PLOT)).toEqual({ start: 250, center: 300, width: 100 })
  })

  test('puts a single band in the middle of the plot', () => {
    expect(getChartBand(0, 1, PLOT)).toEqual({ start: 50, center: 200, width: 300 })
  })

  test('has the width 0 without bands', () => {
    expect(getChartBand(0, 0, PLOT).width).toBe(0)
  })
})
