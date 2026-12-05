import { describe, expect, test } from 'vitest'
import { joinIds } from './join-ids'

describe('joinIds', () => {
  test('joins the ids with a space', () => {
    expect(joinIds('a', 'b')).toBe('a b')
  })

  test('skips empty values', () => {
    expect(joinIds(undefined, 'a', false, '')).toBe('a')
  })

  test('is undefined when nothing is left', () => {
    expect(joinIds(undefined, false)).toBeUndefined()
  })
})
