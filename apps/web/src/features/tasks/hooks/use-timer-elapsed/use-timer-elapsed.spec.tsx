import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { useTimerElapsed } from './use-timer-elapsed'

const NOW = new Date('2026-12-12T10:00:00.000Z')

describe('useTimerElapsed', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
  })

  afterEach(() => vi.useRealTimers())

  test('counts from the start of the timer, not from the moment it is shown', () => {
    const startedAt = new Date(NOW.getTime() - 754_000).toISOString()

    const { result } = renderHook(() => useTimerElapsed(startedAt))

    expect(result.current).toBe('12:34')
  })

  test('ticks every second', () => {
    const { result } = renderHook(() => useTimerElapsed(NOW.toISOString()))

    expect(result.current).toBe('0:00')

    act(() => {
      vi.advanceTimersByTime(3000)
    })

    expect(result.current).toBe('0:03')
  })

  test('stops ticking when it is unmounted', () => {
    const { unmount } = renderHook(() => useTimerElapsed(NOW.toISOString()))

    unmount()

    expect(vi.getTimerCount()).toBe(0)
  })

  test('shows zero for a start in the future', () => {
    const startedAt = new Date(NOW.getTime() + 30_000).toISOString()

    const { result } = renderHook(() => useTimerElapsed(startedAt))

    expect(result.current).toBe('0:00')
  })
})
