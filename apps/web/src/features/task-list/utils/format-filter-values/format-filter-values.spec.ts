import { describe, expect, test } from 'vitest'
import { formatFilterValues } from './format-filter-values'

describe('formatFilterValues', () => {
  test('lists one value and two values as they are', () => {
    expect(formatFilterValues(['Пишу'])).toBe('Пишу')
    expect(formatFilterValues(['Пишу', 'У керівника'])).toBe('Пишу, У керівника')
  })

  test('counts the values after the second one', () => {
    expect(formatFilterValues(['a', 'b', 'c'])).toBe('a, b +1')
    expect(formatFilterValues(['a', 'b', 'c', 'd', 'e'])).toBe('a, b +3')
  })
})
