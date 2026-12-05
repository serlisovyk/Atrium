import { describe, expect, test } from 'vitest'
import { wrapIndex } from './wrap-index'

describe('wrapIndex', () => {
  test('wraps past the end to 0', () => {
    expect(wrapIndex(3, 3)).toBe(0)
  })

  test('wraps below 0 to the last index', () => {
    expect(wrapIndex(-1, 3)).toBe(2)
  })

  test('keeps an index in range', () => {
    expect(wrapIndex(1, 3)).toBe(1)
  })
})
