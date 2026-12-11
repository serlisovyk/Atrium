import { describe, expect, test } from 'vitest'
import { getAriaSort } from './get-aria-sort'

describe('getAriaSort', () => {
  test('names nothing for a column that is not sorted', () => {
    expect(getAriaSort(false, undefined)).toBeUndefined()
    expect(getAriaSort(false, 'desc')).toBeUndefined()
  })

  test('is ascending for a sorted column without a direction or with asc', () => {
    expect(getAriaSort(true, undefined)).toBe('ascending')
    expect(getAriaSort(true, 'asc')).toBe('ascending')
  })

  test('is descending for a sorted column with desc', () => {
    expect(getAriaSort(true, 'desc')).toBe('descending')
  })
})
