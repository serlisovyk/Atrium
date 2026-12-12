import { describe, expect, test } from 'vitest'
import { buildLinePath } from './build-line-path'

describe('buildLinePath', () => {
  test('moves to the first point and draws lines to the rest', () => {
    expect(
      buildLinePath([
        { x: 0, y: 10 },
        { x: 5, y: 20 },
        { x: 10, y: 5 },
      ]),
    ).toBe('M0 10L5 20L10 5')
  })

  test('starts a new piece after a gap', () => {
    expect(
      buildLinePath([{ x: 0, y: 10 }, null, { x: 10, y: 5 }, { x: 15, y: 5 }]),
    ).toBe('M0 10M10 5L15 5')
  })

  test('is empty without points', () => {
    expect(buildLinePath([])).toBe('')
    expect(buildLinePath([null, null])).toBe('')
  })

  test('rounds the coordinates to two decimals', () => {
    expect(buildLinePath([{ x: 1.23456, y: 2.5 }])).toBe('M1.23 2.5')
  })
})
