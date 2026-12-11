import { SORT_DIRECTION, type SortDirection } from '@atrium/shared'

export function getAriaSort(
  isSorted: boolean,
  direction: SortDirection | undefined,
) {
  if (!isSorted) return

  if (direction === SORT_DIRECTION.DESC) return 'descending'

  return 'ascending'
}
