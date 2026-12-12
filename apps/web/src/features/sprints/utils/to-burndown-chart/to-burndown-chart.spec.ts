import { describe, expect, test } from 'vitest'
import type { BurndownDay } from '@atrium/shared'
import { toBurndownChart } from './to-burndown-chart'

const DAYS: BurndownDay[] = [
  { date: '2026-12-01', scope: 10, remaining: 10, ideal: 6.67 },
  { date: '2026-12-02', scope: 12, remaining: 7, ideal: 3.33 },
  { date: '2026-12-03', scope: null, remaining: null, ideal: 0 },
]

describe('toBurndownChart', () => {
  test('takes a label, a remaining, a scope and an ideal value per day', () => {
    const chart = toBurndownChart(DAYS, '2026-12-02', 'en')

    expect(chart.labels).toEqual(['Dec 1', 'Dec 2', 'Dec 3'])
    expect(chart.remaining).toEqual([10, 7, null])
    expect(chart.scope).toEqual([10, 12, null])
    expect(chart.ideal).toEqual([6.67, 3.33, 0])
  })

  test('puts the marker on today', () => {
    expect(toBurndownChart(DAYS, '2026-12-02', 'en').todayIndex).toBe(1)
  })

  test('has no marker when today is not a day of the sprint', () => {
    expect(toBurndownChart(DAYS, '2026-12-20', 'en').todayIndex).toBeNull()
  })

  test('formats the labels in the language', () => {
    expect(toBurndownChart(DAYS, null, 'uk').labels[0]).toBe('1 груд.')
  })

  test('is empty without days', () => {
    expect(toBurndownChart([], '2026-12-02', 'en')).toEqual({
      labels: [],
      remaining: [],
      scope: [],
      ideal: [],
      todayIndex: null,
    })
  })
})
