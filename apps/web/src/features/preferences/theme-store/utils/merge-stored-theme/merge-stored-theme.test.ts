import { describe, expect, test } from 'vitest'
import { DEFAULT_THEME } from '@features/preferences/constants'
import type { ThemeState } from '@features/preferences/types'
import { mergeStoredTheme } from './merge-stored-theme'

const current: ThemeState = { theme: DEFAULT_THEME, setTheme: () => undefined }

describe('mergeStoredTheme', () => {
  test('merges a valid stored theme into the current state', () => {
    const merged = mergeStoredTheme({ theme: 'dark' }, current)

    expect(merged.theme).toBe('dark')
    expect(merged.setTheme).toBe(current.setTheme)
  })

  test('keeps the current state for a theme it does not know', () => {
    expect(mergeStoredTheme({ theme: 'pink' }, current)).toBe(current)
  })

  test('keeps the current state for a value that is not an object', () => {
    expect(mergeStoredTheme(null, current)).toBe(current)
  })
})
