import { afterEach, describe, expect, test, vi } from 'vitest'
import { DEFAULT_THEME, THEME_STORAGE_KEY } from '../constants'
import { useThemeStore } from './theme.store'

describe('useThemeStore', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    useThemeStore.setState({ theme: DEFAULT_THEME })
    document.documentElement.removeAttribute('data-theme')
  })

  test('starts as system when nothing is stored', async () => {
    await useThemeStore.persist.rehydrate()

    expect(useThemeStore.getState().theme).toBe(DEFAULT_THEME)
  })

  test('ignores a stored theme it does not know', async () => {
    localStorage.setItem(
      THEME_STORAGE_KEY,
      JSON.stringify({ state: { theme: 'pink' }, version: 0 }),
    )

    await useThemeStore.persist.rehydrate()

    expect(useThemeStore.getState().theme).toBe(DEFAULT_THEME)
  })

  test('ignores a stored theme without a state', async () => {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify({ version: 0 }))

    await useThemeStore.persist.rehydrate()

    expect(useThemeStore.getState().theme).toBe(DEFAULT_THEME)
  })

  test('ignores a bare stored value that is not JSON', async () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')

    await expect(useThemeStore.persist.rehydrate()).resolves.not.toThrow()

    expect(useThemeStore.getState().theme).toBe(DEFAULT_THEME)
  })

  test('ignores corrupt stored JSON', async () => {
    localStorage.setItem(THEME_STORAGE_KEY, '{"state":{"theme":')

    await expect(useThemeStore.persist.rehydrate()).resolves.not.toThrow()

    expect(useThemeStore.getState().theme).toBe(DEFAULT_THEME)
  })

  test('setTheme dark persists it and sets data-theme dark', () => {
    useThemeStore.getState().setTheme('dark')

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toContain('"theme":"dark"')
  })

  test('setTheme system removes data-theme', () => {
    useThemeStore.getState().setTheme('dark')

    useThemeStore.getState().setTheme('system')

    expect(document.documentElement).not.toHaveAttribute('data-theme')
  })

  test('setTheme still applies the theme when the storage throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })

    expect(() => {
      useThemeStore.getState().setTheme('light')
    }).not.toThrow()
    expect(document.documentElement).toHaveAttribute('data-theme', 'light')
  })
  test('clearing the persisted theme removes it from the storage', () => {
    useThemeStore.getState().setTheme('dark')

    useThemeStore.persist.clearStorage()

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()
  })
})
