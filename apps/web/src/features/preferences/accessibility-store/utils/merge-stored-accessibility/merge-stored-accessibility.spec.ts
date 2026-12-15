import { describe, expect, test } from 'vitest'
import { DEFAULT_ACCESSIBILITY } from '@features/preferences/constants'
import type { AccessibilityState } from '@features/preferences/types'
import { mergeStoredAccessibility } from './merge-stored-accessibility'

const current: AccessibilityState = {
  ...DEFAULT_ACCESSIBILITY,
  setAccessibility: () => undefined,
  resetAccessibility: () => undefined,
}

describe('mergeStoredAccessibility', () => {
  test('merges the stored values into the current state', () => {
    const merged = mergeStoredAccessibility(
      { textSize: 'large', highContrast: true },
      current,
    )

    expect(merged).toMatchObject({
      textSize: 'large',
      highContrast: true,
      underlineLinks: false,
      reduceMotion: false,
    })
    expect(merged.setAccessibility).toBe(current.setAccessibility)
  })

  test('falls back to the default of a field that is not valid and keeps the others', () => {
    const merged = mergeStoredAccessibility(
      { textSize: 'huge', highContrast: 'yes', reduceMotion: true },
      current,
    )

    expect(merged).toMatchObject({
      textSize: 'standard',
      highContrast: false,
      reduceMotion: true,
    })
  })

  test.each([null, undefined, 'dark', 5, []])(
    'keeps the current state for %j',
    (persisted) => {
      expect(mergeStoredAccessibility(persisted, current)).toBe(current)
    },
  )
})
