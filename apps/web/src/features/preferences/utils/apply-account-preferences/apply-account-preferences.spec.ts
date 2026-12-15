import { afterEach, describe, expect, test } from 'vitest'
import { i18n, LANGUAGE_STORAGE_KEY } from '@shared/i18n'
import { useAccessibilityStore } from '../../accessibility-store'
import {
  ACCESSIBILITY_STORAGE_KEY,
  DEFAULT_ACCESSIBILITY,
  DEFAULT_THEME,
  THEME_STORAGE_KEY,
} from '../../constants'
import { useThemeStore } from '../../theme-store'
import { applyAccountPreferences } from './apply-account-preferences'

describe('applyAccountPreferences', () => {
  afterEach(() => {
    localStorage.clear()
    useThemeStore.setState({ theme: DEFAULT_THEME })
    useAccessibilityStore.setState(DEFAULT_ACCESSIBILITY)
    document.documentElement.removeAttribute('data-theme')
    document.documentElement.removeAttribute('style')
    document.documentElement.removeAttribute('data-contrast')
  })

  test('switches the language and the theme and keeps both in the browser', () => {
    applyAccountPreferences({
      language: 'en',
      theme: 'dark',
      ...DEFAULT_ACCESSIBILITY,
    })

    expect(i18n.language).toBe('en')
    expect(document.documentElement).toHaveAttribute('lang', 'en')
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')
    expect(useThemeStore.getState().theme).toBe('dark')
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toContain('"theme":"dark"')
  })

  test('puts the system theme back', () => {
    useThemeStore.setState({ theme: 'dark' })

    applyAccountPreferences({
      language: 'uk',
      theme: 'system',
      ...DEFAULT_ACCESSIBILITY,
    })

    expect(document.documentElement).not.toHaveAttribute('data-theme')
  })

  test('puts only the accessibility settings of a whole user into the store', () => {
    const user = {
      id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
      email: 'ada@example.com',
      name: 'Ada',
      language: 'uk',
      theme: 'system',
      ...DEFAULT_ACCESSIBILITY,
    } as const

    applyAccountPreferences(user)

    const state = useAccessibilityStore.getState()

    expect(state).not.toHaveProperty('id')
    expect(state).not.toHaveProperty('email')
    expect(state).not.toHaveProperty('name')
    expect(localStorage.getItem(ACCESSIBILITY_STORAGE_KEY)).not.toContain('email')
  })

  test('replaces the accessibility settings of the browser with the ones of the account', () => {
    useAccessibilityStore.setState({ highContrast: true })

    applyAccountPreferences({
      language: 'uk',
      theme: 'system',
      textSize: 'large',
      highContrast: false,
      underlineLinks: true,
      reduceMotion: false,
    })

    expect(useAccessibilityStore.getState()).toMatchObject({
      textSize: 'large',
      highContrast: false,
      underlineLinks: true,
    })
    expect(document.documentElement.style.fontSize).toBe('112%')
    expect(document.documentElement).not.toHaveAttribute('data-contrast')
    expect(document.documentElement).toHaveAttribute('data-links', 'underline')
    expect(localStorage.getItem(ACCESSIBILITY_STORAGE_KEY)).toContain(
      '"textSize":"large"',
    )
  })
})
