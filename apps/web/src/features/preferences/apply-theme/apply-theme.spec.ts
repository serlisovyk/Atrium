import { afterEach, describe, expect, test, vi } from 'vitest'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { applyTheme } from './apply-theme'

function stubViewTransition() {
  const startViewTransition = vi.fn((update: () => void) => {
    update()

    return {}
  })

  Object.defineProperty(document, 'startViewTransition', {
    value: startViewTransition,
    configurable: true,
  })

  return startViewTransition
}

afterEach(() => {
  Reflect.deleteProperty(document, 'startViewTransition')
  document.documentElement.removeAttribute('data-theme')
})

describe('applyTheme', () => {
  test('writes the theme through a view transition when the browser has one', () => {
    const startViewTransition = stubViewTransition()

    applyTheme('dark')

    expect(startViewTransition).toHaveBeenCalledTimes(1)
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  })

  test('removes the attribute for the system theme through a view transition', () => {
    document.documentElement.dataset.theme = 'dark'

    const startViewTransition = stubViewTransition()

    applyTheme('system')

    expect(startViewTransition).toHaveBeenCalledTimes(1)
    expect(document.documentElement).not.toHaveAttribute('data-theme')
  })

  test('changes the theme at once when the browser has no view transitions', () => {
    applyTheme('dark')

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  })

  test('does not animate when the system asks to reduce motion', () => {
    const startViewTransition = stubViewTransition()

    stubMatchMedia(true)
    applyTheme('dark')

    expect(startViewTransition).not.toHaveBeenCalled()
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  })

  test('does not animate when asked not to', () => {
    const startViewTransition = stubViewTransition()

    applyTheme('dark', { animated: false })

    expect(startViewTransition).not.toHaveBeenCalled()
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  })

  test('does nothing when the theme is already applied', () => {
    document.documentElement.dataset.theme = 'dark'

    const startViewTransition = stubViewTransition()

    applyTheme('dark')

    expect(startViewTransition).not.toHaveBeenCalled()
  })
})
