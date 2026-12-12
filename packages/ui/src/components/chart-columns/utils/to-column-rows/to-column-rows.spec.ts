import { describe, expect, test } from 'vitest'
import type { ChartSeries } from '../../../../types'
import { toColumnRows } from './to-column-rows'

const SERIES: ChartSeries[] = [
  { name: 'Remaining', values: [5, null], tone: 'primary' },
  { name: 'Ideal', values: [4, 2], tone: 'muted' },
]

describe('toColumnRows', () => {
  test('takes the value of every series at the index', () => {
    expect(toColumnRows(SERIES, 0)).toEqual([
      { name: 'Remaining', value: 5 },
      { name: 'Ideal', value: 4 },
    ])
  })

  test('shows a dash for a missing value', () => {
    expect(toColumnRows(SERIES, 1)).toEqual([
      { name: 'Remaining', value: '—' },
      { name: 'Ideal', value: 2 },
    ])
  })
})
