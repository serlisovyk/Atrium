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

  test('restores a draft without the pictures that never arrived', () => {
    writeDraft('key', 'a\n![Uploading…](atrium-upload:k1)\nb')

    const { result } = renderHook(() => useDraft('key'))

    expect(result.current.restored).toBe('a\nb')
  })

  test('restores nothing when only such a picture was typed', () => {
    writeDraft('key', '![Uploading…](atrium-upload:k1)')

    const { result } = renderHook(() => useDraft('key'))

    expect(result.current.restored).toBeNull()
  })

  test('restores nothing when there is no draft', () => {
    const { result } = renderHook(() => useDraft('key'))

    expect(result.current.restored).toBeNull()
  })

  test('keeps the version the text was written against', () => {
    const base = { text: 'Old', updatedAt: '2026-12-22T10:00:00.000Z' }
    const writer = renderHook(() => useDraft('key'))

    act(() => writer.result.current.save('Hello', base))
    writer.unmount()

    const reader = renderHook(() => useDraft('key'))

    expect(reader.result.current.restored).toBe('Hello')
    expect(reader.result.current.restoredBase).toEqual(base)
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

    expect(readDraft('key')?.text).toBe('Hello')
  })

  test('writes the pending text when the component unmounts', () => {
    const { result, unmount } = renderHook(() => useDraft('key'))

    act(() => result.current.save('Hello'))
    unmount()

    expect(readDraft('key')?.text).toBe('Hello')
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
