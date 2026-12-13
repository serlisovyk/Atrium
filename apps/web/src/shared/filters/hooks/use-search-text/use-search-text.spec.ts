import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { SEARCH_DEBOUNCE_MS } from '../../constants'
import { useSearchText } from './use-search-text'

function render(value: string | undefined) {
  const onCommit = vi.fn()

  const { result, rerender } = renderHook(
    (current: string | undefined) => useSearchText(current, onCommit),
    { initialProps: value },
  )

  return { result, rerender, onCommit }
}

describe('useSearchText', () => {
  beforeEach(() => vi.useFakeTimers())

  afterEach(() => vi.useRealTimers())

  test('starts with the value of the address', () => {
    const { result } = render('Марта')

    expect(result.current.text).toBe('Марта')
  })

  test('commits the trimmed text once typing pauses', () => {
    const { result, onCommit } = render(undefined)

    act(() => result.current.setText(' Мар'))
    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 1)
    })

    expect(onCommit).not.toHaveBeenCalled()

    act(() => result.current.setText(' Марта '))
    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS)
    })

    expect(onCommit).toHaveBeenCalledExactlyOnceWith('Марта')
  })

  test('commits nothing for a text that is only spaces', () => {
    const { result, onCommit } = render(undefined)

    act(() => result.current.setText('   '))
    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS)
    })

    expect(onCommit).not.toHaveBeenCalled()
  })

  test('commits undefined when the text is cleared', () => {
    const { result, onCommit } = render('Марта')

    act(() => result.current.setText(''))
    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS)
    })

    expect(onCommit).toHaveBeenCalledExactlyOnceWith(undefined)
  })

  test('follows a value that changed in the address', () => {
    const { result, rerender } = render('Марта')

    rerender(undefined)

    expect(result.current.text).toBe('')
  })
})
