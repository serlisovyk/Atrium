import { describe, expect, test } from 'vitest'
import { isOutsideReuseWindow } from '@modules/identity/sessions/sessions.utils'

describe('isOutsideReuseWindow', () => {
  const now = new Date('2026-12-05T12:00:00.000Z')

  test.each([
    [0, false],
    [9_999, false],
    [10_000, false],
    [10_001, true],
    [60_000, true],
  ])('a token rotated %i ms ago is outside the window: %s', (age, isOutside) => {
    const rotatedAt = new Date(now.getTime() - age)

    expect(isOutsideReuseWindow(rotatedAt, now)).toBe(isOutside)
  })
})
