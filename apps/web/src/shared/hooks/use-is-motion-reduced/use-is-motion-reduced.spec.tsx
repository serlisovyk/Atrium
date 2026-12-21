import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { useIsMotionReduced } from './use-is-motion-reduced'

function stubSystemMotion(isReduced: boolean) {
  return stubMatchMedia(isReduced).emitChange
}

describe('useIsMotionReduced', () => {
  afterEach(() => document.documentElement.removeAttribute('data-motion'))

  test('follows the system setting', () => {
    const setSystemMotion = stubSystemMotion(false)

    const { result } = renderHook(() => useIsMotionReduced())

    expect(result.current).toBe(false)

    act(() => setSystemMotion(true))

    expect(result.current).toBe(true)
  })

  test('follows the attribute of the settings', async () => {
    stubSystemMotion(false)

    const { result } = renderHook(() => useIsMotionReduced())

    await act(async () => {
      document.documentElement.dataset.motion = 'reduce'
      await Promise.resolve()
    })

    expect(result.current).toBe(true)

    await act(async () => {
      document.documentElement.removeAttribute('data-motion')
      await Promise.resolve()
    })

    expect(result.current).toBe(false)
  })
})
