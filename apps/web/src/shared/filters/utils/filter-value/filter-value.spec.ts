import { describe, expect, test } from 'vitest'
import { joinFilterValue, splitFilterValue } from './filter-value'

describe('splitFilterValue', () => {
  test('splits a comma-separated list into its values', () => {
    expect(splitFilterValue('a,b,c')).toEqual(['a', 'b', 'c'])
  })

  test('is empty for no value and for an empty one', () => {
    expect(splitFilterValue(undefined)).toEqual([])
    expect(splitFilterValue('')).toEqual([])
  })

  test('drops empty parts', () => {
    expect(splitFilterValue('a,,b,')).toEqual(['a', 'b'])
  })
})

describe('joinFilterValue', () => {
  test('joins the values with commas', () => {
    expect(joinFilterValue(['a', 'b'])).toBe('a,b')
  })

  test('is nothing for no values, so the param leaves the address', () => {
    expect(joinFilterValue([])).toBeUndefined()
  })
})
