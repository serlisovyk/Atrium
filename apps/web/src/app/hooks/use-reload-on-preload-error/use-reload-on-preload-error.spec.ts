import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { useReloadOnPreloadError } from './use-reload-on-preload-error'

function failPreload() {
  const event = new Event('vite:preloadError', { cancelable: true })

  window.dispatchEvent(event)

  return event
}

describe('useReloadOnPreloadError', () => {
  const reload = vi.fn()

  beforeEach(() => {
    vi.stubGlobal('location', { reload })
    sessionStorage.clear()
    reload.mockClear()
  })

  test('reloads the page once on a failed preload and keeps Vite from throwing', () => {
    renderHook(() => useReloadOnPreloadError())

    const first = failPreload()
    const second = failPreload()

    expect(reload).toHaveBeenCalledOnce()
    expect(first.defaultPrevented).toBe(true)
    expect(second.defaultPrevented).toBe(false)
  })

  test('stops listening when it unmounts', () => {
    const { unmount } = renderHook(() => useReloadOnPreloadError())

    unmount()
    failPreload()

    expect(reload).not.toHaveBeenCalled()
  })
})
