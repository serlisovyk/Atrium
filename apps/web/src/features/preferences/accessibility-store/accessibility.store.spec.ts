import { afterEach, describe, expect, test, vi } from 'vitest'
import { ACCESSIBILITY_STORAGE_KEY, DEFAULT_ACCESSIBILITY } from '../constants'
import { useAccessibilityStore } from './accessibility.store'

const root = document.documentElement

describe('useAccessibilityStore', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    useAccessibilityStore.setState(DEFAULT_ACCESSIBILITY)
    root.removeAttribute('style')
    root.removeAttribute('data-contrast')
    root.removeAttribute('data-links')
    root.removeAttribute('data-motion')
  })

  test('starts with the defaults when nothing is stored', async () => {
    await useAccessibilityStore.persist.rehydrate()

    expect(useAccessibilityStore.getState()).toMatchObject(DEFAULT_ACCESSIBILITY)
  })

  test('reads the stored values', async () => {
    localStorage.setItem(
      ACCESSIBILITY_STORAGE_KEY,
      JSON.stringify({
        state: { textSize: 'large', reduceMotion: true },
        version: 0,
      }),
    )

    await useAccessibilityStore.persist.rehydrate()

    expect(useAccessibilityStore.getState()).toMatchObject({
      textSize: 'large',
      highContrast: false,
      reduceMotion: true,
    })
  })

  test.each(['{"state":{"textSize":', 'large', '{"version":0}'])(
    'ignores the stored value %s',
    async (stored) => {
      localStorage.setItem(ACCESSIBILITY_STORAGE_KEY, stored)

      await expect(useAccessibilityStore.persist.rehydrate()).resolves.not.toThrow()

      expect(useAccessibilityStore.getState()).toMatchObject(DEFAULT_ACCESSIBILITY)
    },
  )

  test('setAccessibility applies the change to the page and keeps it in the browser', () => {
    useAccessibilityStore
      .getState()
      .setAccessibility({ textSize: 'large', highContrast: true })

    expect(root.style.fontSize).toBe('112%')
    expect(root).toHaveAttribute('data-contrast', 'more')
    expect(localStorage.getItem(ACCESSIBILITY_STORAGE_KEY)).toContain(
      '"textSize":"large"',
    )
  })

  test('setAccessibility changes only the given values', () => {
    useAccessibilityStore.getState().setAccessibility({ underlineLinks: true })
    useAccessibilityStore.getState().setAccessibility({ reduceMotion: true })

    expect(useAccessibilityStore.getState()).toMatchObject({
      underlineLinks: true,
      reduceMotion: true,
      highContrast: false,
    })
  })

  test('setAccessibility still applies the change when the storage throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })

    expect(() =>
      useAccessibilityStore.getState().setAccessibility({ highContrast: true }),
    ).not.toThrow()
    expect(root).toHaveAttribute('data-contrast', 'more')
  })

  test('resetAccessibility puts the defaults back and clears the key', () => {
    useAccessibilityStore.getState().setAccessibility({
      textSize: 'xlarge',
      highContrast: true,
      underlineLinks: true,
      reduceMotion: true,
    })

    useAccessibilityStore.getState().resetAccessibility()

    expect(useAccessibilityStore.getState()).toMatchObject(DEFAULT_ACCESSIBILITY)
    expect(root.style.fontSize).toBe('')
    expect(root).not.toHaveAttribute('data-contrast')
    expect(root).not.toHaveAttribute('data-links')
    expect(root).not.toHaveAttribute('data-motion')
    expect(localStorage.getItem(ACCESSIBILITY_STORAGE_KEY)).toBeNull()
  })
})
