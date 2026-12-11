import { describe, expect, test } from 'vitest'
import { toStringList } from './to-string-list'

describe('toStringList', () => {
  test.each([undefined, null, 'bug', 3, { 0: 'bug' }])(
    'is an empty list for %j, which is not an array',
    (value) => {
      expect(toStringList(value)).toEqual([])
    },
  )

  test('keeps the strings of a list and drops the other items', () => {
    expect(toStringList(['bug', 1, null, 'design', undefined, {}])).toEqual([
      'bug',
      'design',
    ])
  })

  test('is an empty list for an empty list', () => {
    expect(toStringList([])).toEqual([])
  })
})
