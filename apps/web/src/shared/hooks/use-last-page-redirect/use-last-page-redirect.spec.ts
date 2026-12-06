import { renderHook } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { useLastPageRedirect } from './use-last-page-redirect'

function render(page: number, pageCount: number, isSettled = true) {
  const replacePage = vi.fn()

  const { rerender } = renderHook(
    (props) => useLastPageRedirect({ ...props, replacePage }),
    { initialProps: { page, pageCount, isSettled } },
  )

  return { replacePage, rerender }
}

describe('useLastPageRedirect', () => {
  test('goes to the last page when the page is past it', () => {
    const { replacePage } = render(99, 3)

    expect(replacePage).toHaveBeenCalledExactlyOnceWith(3)
  })

  test('goes to the first page when there are no pages', () => {
    const { replacePage } = render(4, 0)

    expect(replacePage).toHaveBeenCalledExactlyOnceWith(1)
  })

  test('stays on the last page and on the first page of an empty list', () => {
    expect(render(3, 3).replacePage).not.toHaveBeenCalled()
    expect(render(1, 0).replacePage).not.toHaveBeenCalled()
  })

  test('waits until the data is settled', () => {
    const { replacePage, rerender } = render(99, 3, false)

    expect(replacePage).not.toHaveBeenCalled()

    rerender({ page: 99, pageCount: 3, isSettled: true })

    expect(replacePage).toHaveBeenCalledExactlyOnceWith(3)
  })
})
