import { act, renderHook } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { useMediaQuery } from './use-media-query'

const QUERY = '(width >= 64rem)'

describe('useMediaQuery', () => {
  test('is true while the query matches', () => {
    stubMatchMedia(true)

    const { result } = renderHook(() => useMediaQuery(QUERY))

    expect(result.current).toBe(true)
  })

  test('is false while it does not', () => {
    stubMatchMedia(false)

    const { result } = renderHook(() => useMediaQuery(QUERY))

    expect(result.current).toBe(false)
  })

  test('follows the browser when the match changes', () => {
    const { emitChange } = stubMatchMedia(false)

    const { result } = renderHook(() => useMediaQuery(QUERY))

    act(() => emitChange(true))

    expect(result.current).toBe(true)
  })

  test('stops listening when it unmounts', () => {
    const { getListenerCount } = stubMatchMedia(false)

    const { unmount } = renderHook(() => useMediaQuery(QUERY))

    expect(getListenerCount()).toBe(1)

    unmount()

    expect(getListenerCount()).toBe(0)
  })
})
