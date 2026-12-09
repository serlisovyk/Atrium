import type { ClientRect } from '@dnd-kit/core'
import { describe, expect, test } from 'vitest'
import { isBelowOver } from './is-below-over'

function rectAt(top: number, height: number): ClientRect {
  return { top, height, left: 0, width: 100, bottom: top + height, right: 100 }
}

describe('isBelowOver', () => {
  test('is true when the dragged card is below the whole card it is over', () => {
    expect(isBelowOver(rectAt(260, 50), rectAt(100, 100))).toBe(true)
  })

  test('is false when it is still level with the card', () => {
    expect(isBelowOver(rectAt(150, 50), rectAt(100, 100))).toBe(false)
  })

  test('is false while the card has not moved yet', () => {
    expect(isBelowOver(null, rectAt(100, 100))).toBe(false)
  })
})
