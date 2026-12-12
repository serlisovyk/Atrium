import { describe, expect, test } from 'vitest'
import { getChartY } from './get-chart-y'

const PLOT = { left: 50, top: 10, width: 300, height: 100 }

describe('getChartY', () => {
  test('puts 0 on the bottom edge and the maximum on the top edge', () => {
    expect(getChartY(0, 10, PLOT)).toBe(110)
    expect(getChartY(10, 10, PLOT)).toBe(10)
    expect(getChartY(5, 10, PLOT)).toBe(60)
  })

  test('stays on the bottom edge when the maximum is 0', () => {
    expect(getChartY(0, 0, PLOT)).toBe(110)
  })
})
