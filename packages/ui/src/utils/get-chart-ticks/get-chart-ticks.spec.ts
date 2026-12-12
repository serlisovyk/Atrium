import { describe, expect, test } from 'vitest'
import { getChartTicks } from './get-chart-ticks'

describe('getChartTicks', () => {
  test('starts at 0 and ends at or above the maximum', () => {
    const ticks = getChartTicks(13)

    expect(ticks[0]).toBe(0)
    expect(ticks.at(-1)).toBeGreaterThanOrEqual(13)
  })

  test('steps by a round whole number', () => {
    expect(getChartTicks(13)).toEqual([0, 5, 10, 15])
    expect(getChartTicks(5)).toEqual([0, 2, 4, 6])
    expect(getChartTicks(100)).toEqual([0, 50, 100])
  })

  test('has the ticks 0 and 1 for a chart of zeros', () => {
    expect(getChartTicks(0)).toEqual([0, 1])
  })

  test('rounds a fractional maximum up', () => {
    expect(getChartTicks(0.4)).toEqual([0, 1])
    expect(getChartTicks(4.3).at(-1)).toBeGreaterThanOrEqual(4.3)
  })

  test('treats a negative or a non-finite maximum as zero', () => {
    expect(getChartTicks(-3)).toEqual([0, 1])
    expect(getChartTicks(Number.NaN)).toEqual([0, 1])
  })
})
