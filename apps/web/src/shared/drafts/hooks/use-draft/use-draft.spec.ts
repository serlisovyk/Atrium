import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { readDraft } from '../../utils/read-draft'
import { writeDraft } from '../../utils/write-draft'
import { useDraft } from './use-draft'

describe('useDraft', () => {
  beforeEach(() => vi.useFakeTimers())

  afterEach(() => {
    vi.useRealTimers()
    localStorage.clear()
  })

  test('restores the stored text', () => {
    writeDraft('key', 'Hello')

    const { result } = renderHook(() => useDraft('key'))

    expect(result.current.restored).toBe('Hello')
  })

  test('restores nothing when there is no draft', () => {
    const { result } = renderHook(() => useDraft('key'))

    expect(result.current.restored).toBeNull()
  })

  test('writes the text 500 ms after the last change', () => {
    const { result } = renderHook(() => useDraft('key'))

    act(() => result.current.save('Hel'))
    act(() => {
      vi.advanceTimersByTime(400)
    })
    act(() => result.current.save('Hello'))
    act(() => {
      vi.advanceTimersByTime(400)
    })

    expect(readDraft('key')).toBeNull()

    act(() => {
      vi.advanceTimersByTime(100)
    })

    expect(readDraft('key')).toBe('Hello')
  })

  test('writes the pending text when the component unmounts', () => {
    const { result, unmount } = renderHook(() => useDraft('key'))

    act(() => result.current.save('Hello'))
    unmount()

    expect(readDraft('key')).toBe('Hello')
  })

  test('discard removes the draft and the pending write', () => {
    writeDraft('key', 'Old')

    const { result, unmount } = renderHook(() => useDraft('key'))

    act(() => result.current.save('Hello'))
    act(() => result.current.discard())
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    unmount()

    expect(readDraft('key')).toBeNull()
  })
})
