import { renderHook } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { useAuditPage } from './use-audit-page'

describe('useAuditPage', () => {
  test('reads the page of the address, the first one by default', () => {
    const change = vi.fn()

    expect(
      renderHook(() => useAuditPage({ page: 3 }, change)).result.current.page,
    ).toBe(3)
    expect(renderHook(() => useAuditPage({}, change)).result.current.page).toBe(1)
  })

  test('changes the page and scrolls to the top', () => {
    const change = vi.fn()

    const { result } = renderHook(() =>
      useAuditPage({ searchTerm: 'Марта' }, change),
    )

    result.current.changePage(2)

    expect(change).toHaveBeenCalledExactlyOnceWith(
      { page: 2 },
      { isScrollReset: true },
    )
  })

  test('leaves the page out of the address for the first page', () => {
    const change = vi.fn()

    const { result } = renderHook(() => useAuditPage({ page: 2 }, change))

    result.current.changePage(1)

    expect(change).toHaveBeenCalledExactlyOnceWith(
      { page: undefined },
      { isScrollReset: true },
    )
  })

  test('replaces the entry when it moves to the last page', () => {
    const change = vi.fn()

    const { result } = renderHook(() => useAuditPage({ page: 99 }, change))

    result.current.replacePage(3)

    expect(change).toHaveBeenCalledExactlyOnceWith(
      { page: 3 },
      { isReplace: true, isScrollReset: true },
    )
  })
})
