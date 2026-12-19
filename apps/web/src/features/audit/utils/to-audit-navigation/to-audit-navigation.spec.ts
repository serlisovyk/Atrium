import { describe, expect, test } from 'vitest'
import type { AuditSearch } from '../../types'
import { toAuditNavigation } from './to-audit-navigation'

describe('toAuditNavigation', () => {
  test('merges the changes into the search of the address', () => {
    const { search } = toAuditNavigation<AuditSearch>(
      { searchTerm: 'Марта', page: undefined },
      {},
    )

    expect(search({ from: '2026-12-01', page: 3 })).toEqual({
      from: '2026-12-01',
      searchTerm: 'Марта',
      page: undefined,
    })
  })

  test('pushes an entry and keeps the scroll unless told otherwise', () => {
    expect(toAuditNavigation({}, {})).toMatchObject({
      replace: false,
      resetScroll: false,
    })
  })

  test('can replace the entry and scroll to the top', () => {
    expect(
      toAuditNavigation({}, { isReplace: true, isScrollReset: true }),
    ).toMatchObject({ replace: true, resetScroll: true })
  })
})
