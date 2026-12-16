import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { useDebouncedValue } from './use-debounced-value'

describe('useDebouncedValue', () => {
  beforeEach(() => vi.useFakeTimers())

  afterEach(() => vi.useRealTimers())

  test('gives the first value at once and a changed one after the delay', () => {
    const { result, rerender } = renderHook(
      (value: string) => useDebouncedValue(value, 200),
      { initialProps: 'a' },
    )

    rerender('ab')
    act(() => {
      vi.advanceTimersByTime(199)
    })

    expect(result.current).toBe('a')

    act(() => {
      vi.advanceTimersByTime(1)
    })

    expect(result.current).toBe('ab')
  })

  test('restarts the delay on every change', () => {
    const { result, rerender } = renderHook(
      (value: string) => useDebouncedValue(value, 200),
      { initialProps: 'a' },
    )

    rerender('ab')
    act(() => {
      vi.advanceTimersByTime(150)
    })
    rerender('abc')
    act(() => {
      vi.advanceTimersByTime(150)
    })

    expect(result.current).toBe('a')

    act(() => {
      vi.advanceTimersByTime(50)
    })

    expect(result.current).toBe('abc')
  })
})
