import type { AuditSearch, AuditSearchChange } from '../../types'

export function useAuditPage(search: AuditSearch, change: AuditSearchChange) {
  const { page = 1 } = search

  const changePage = (nextPage: number) => {
    change({ page: nextPage === 1 ? undefined : nextPage }, { isScrollReset: true })
  }

  const replacePage = (nextPage: number) => {
    change(
      { page: nextPage === 1 ? undefined : nextPage },
      { isReplace: true, isScrollReset: true },
    )
  }

  return { page, changePage, replacePage }
}
