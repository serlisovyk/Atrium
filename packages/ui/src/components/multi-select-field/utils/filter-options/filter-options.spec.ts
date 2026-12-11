import { describe, expect, test } from 'vitest'
import { filterOptions } from './filter-options'

const OPTIONS = [
  { value: '1', text: 'Bug' },
  { value: '2', text: 'Debug logs' },
  { value: '3', text: 'Design' },
]

describe('filterOptions', () => {
  test('keeps every option for an empty or blank query', () => {
    expect(filterOptions(OPTIONS, '')).toEqual(OPTIONS)
    expect(filterOptions(OPTIONS, '   ')).toEqual(OPTIONS)
  })

  test('keeps the options whose text contains the query, ignoring case', () => {
    expect(filterOptions(OPTIONS, 'BUG').map(({ value }) => value)).toEqual([
      '1',
      '2',
    ])
  })

  test('ignores spaces around the query', () => {
    expect(filterOptions(OPTIONS, '  design ').map(({ value }) => value)).toEqual([
      '3',
    ])
  })

  test('returns nothing when no text matches', () => {
    expect(filterOptions(OPTIONS, 'docs')).toEqual([])
  })
})
