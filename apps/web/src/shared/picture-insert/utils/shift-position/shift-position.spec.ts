import { describe, expect, test } from 'vitest'
import { shiftPosition } from './shift-position'

const EDIT = { start: 2, end: 6, text: 'ab' }

describe('shiftPosition', () => {
  test.each([
    [1, 1],
    [2, 2],
    [4, 4],
    [6, 4],
    [9, 7],
  ])('moves the position %i to %i', (position, expected) => {
    expect(shiftPosition(position, EDIT)).toBe(expected)
  })
})
