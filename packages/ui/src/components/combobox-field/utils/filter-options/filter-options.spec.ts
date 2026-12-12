import { describe, expect, test } from 'vitest'
import { filterOptions } from './filter-options'

const OPTIONS = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
]

describe('filterOptions', () => {
  test('keeps every option for an empty or blank query', () => {
    expect(filterOptions(OPTIONS, '')).toEqual(OPTIONS)
    expect(filterOptions(OPTIONS, '  ')).toEqual(OPTIONS)
  })

  test('keeps the options whose label contains the query, ignoring case', () => {
    expect(filterOptions(OPTIONS, 'LPH')).toEqual([OPTIONS[0]])
  })

  test('keeps none when nothing matches', () => {
    expect(filterOptions(OPTIONS, 'zzz')).toEqual([])
  })
})
