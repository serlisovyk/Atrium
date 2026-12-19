import type { PageMeta } from '@atrium/shared'

export function getNextPage({
  page,
  pageSize,
  total,
}: PageMeta): number | undefined {
  if (page * pageSize >= total) return undefined

  return page + 1
}
