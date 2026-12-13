import type { AuditSearchOptions } from '../../types'

export function toAuditNavigation<Search extends object>(
  changes: Partial<Search>,
  options: AuditSearchOptions,
) {
  const { isReplace = false, isScrollReset = false } = options

  return {
    search: (previous: Search) => ({ ...previous, ...changes }),
    replace: isReplace,
    resetScroll: isScrollReset,
  }
}
