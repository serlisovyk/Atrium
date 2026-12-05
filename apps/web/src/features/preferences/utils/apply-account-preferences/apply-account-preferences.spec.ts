import { afterEach, describe, expect, test } from 'vitest'
import { i18n, LANGUAGE_STORAGE_KEY } from '@shared/i18n'
import { DEFAULT_THEME, THEME_STORAGE_KEY } from '../../constants'
import { useThemeStore } from '../../theme-store'
import { applyAccountPreferences } from './apply-account-preferences'

describe('applyAccountPreferences', () => {
  afterEach(() => {
    localStorage.clear()
    useThemeStore.setState({ theme: DEFAULT_THEME })
    document.documentElement.removeAttribute('data-theme')
  })

  test('switches the language and the theme and keeps both in the browser', () => {
    applyAccountPreferences({ language: 'en', theme: 'dark' })

    expect(i18n.language).toBe('en')
    expect(document.documentElement).toHaveAttribute('lang', 'en')
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')
    expect(useThemeStore.getState().theme).toBe('dark')
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toContain('"theme":"dark"')
  })

  test('puts the system theme back', () => {
    useThemeStore.setState({ theme: 'dark' })

    applyAccountPreferences({ language: 'uk', theme: 'system' })

    expect(document.documentElement).not.toHaveAttribute('data-theme')
  })
})
