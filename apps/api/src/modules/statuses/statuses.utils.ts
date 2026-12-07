import { OPEN_STATUS_CATEGORIES, STATUS_CATEGORY } from '@atrium/shared'
import type { StatusCategory } from '@atrium/shared'
import type { RequiredStatusCounts } from './statuses.types'

export function isOpenCategory(category: StatusCategory): boolean {
  const openCategories: readonly StatusCategory[] = OPEN_STATUS_CATEGORIES

  return openCategories.includes(category)
}

export function hasRequiredStatuses({
  openCount,
  doneCount,
  replacement,
}: RequiredStatusCounts): boolean {
  const hasOpen =
    openCount > 0 || (replacement !== null && isOpenCategory(replacement))

  const hasDone = doneCount > 0 || replacement === STATUS_CATEGORY.DONE

  return hasOpen && hasDone
}
