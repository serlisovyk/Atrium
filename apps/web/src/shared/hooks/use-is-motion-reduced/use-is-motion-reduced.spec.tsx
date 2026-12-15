import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { useIsMotionReduced } from './use-is-motion-reduced'

function stubSystemMotion(isReduced: boolean) {
  const query = Object.assign(new EventTarget(), { matches: isReduced })

  window.matchMedia = () => query as unknown as MediaQueryList

  return (matches: boolean) => {
    query.matches = matches
    query.dispatchEvent(new Event('change'))
  }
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
