import { describe, expect, test } from 'vitest'
import { ANALYTICS } from '../../testing'
import { toThroughputChart } from './to-throughput-chart'

const { throughput } = ANALYTICS.analytics

describe('toThroughputChart', () => {
  test('has a label and a value per week, oldest first', () => {
    const { labels, values } = toThroughputChart(throughput, 'en')

    expect(labels).toHaveLength(8)
    expect(values).toEqual([0, 1, 0, 2, 1, 0, 4, 3])
  })

  test('labels a week by its Monday in the language', () => {
    const { labels } = toThroughputChart(throughput, 'en')

    expect(labels[0]).toBe('Oct 19')
    expect(labels[7]).toBe('Dec 7')
    expect(toThroughputChart(throughput, 'uk').labels[7]).toMatch(/7\s+груд/)
  })

  test('is empty for no weeks', () => {
    expect(toThroughputChart([], 'en')).toEqual({ labels: [], values: [] })
  })
})
