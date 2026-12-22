import {
  OPEN_STATUS_CATEGORIES,
  rankBetween,
  STATUS_CATEGORY,
  type StatusCategory,
} from '@atrium/shared'
import { toNameKey, withInitialRanks } from '@shared/utils'
import type {
  MovePlan,
  RankedStatus,
  RequiredStatusCounts,
  StatusRow,
} from './statuses.types'

export function filterByName(
  statuses: readonly StatusRow[],
  name: string,
): StatusRow[] {
  const nameKey = toNameKey(name.trim())

  return statuses.filter((status) => toNameKey(status.name.trim()) === nameKey)
}

export function getUnknownNameMessage(name: string): string {
  return `The project has no status named "${name.trim()}"`
}

export function getAmbiguousNameMessage(name: string): string {
  return `Several statuses of the project are named "${name.trim()}": rename one of them in the web app`
}

export function isOpenCategory(category: StatusCategory): boolean {
  const openCategories: readonly StatusCategory[] = OPEN_STATUS_CATEGORIES

  return openCategories.includes(category)
}

export function hasRequiredStatuses(counts: RequiredStatusCounts): boolean {
  const { openCount, doneCount, replacement } = counts

  const hasOpen =
    openCount > 0 || (replacement !== null && isOpenCategory(replacement))

  const hasDone = doneCount > 0 || replacement === STATUS_CATEGORY.DONE

  return hasOpen && hasDone
}

function hasSharedRank(
  otherStatuses: readonly RankedStatus[],
  afterIndex: number,
): boolean {
  const previousStatus = otherStatuses[afterIndex]
  const nextStatus = otherStatuses[afterIndex + 1]

  if (!previousStatus || !nextStatus) return false

  return previousStatus.rank >= nextStatus.rank
}

export function planMove(
  siblings: readonly RankedStatus[],
  id: string,
  afterId: string | null,
): MovePlan | null {
  const otherStatuses = siblings.filter((sibling) => sibling.id !== id)

  const afterIndex = otherStatuses.findIndex(
    (otherStatus) => otherStatus.id === afterId,
  )

  if (afterId !== null && afterIndex === -1) return null

  const hasTie = hasSharedRank(otherStatuses, afterIndex)

  const orderedStatuses = hasTie ? withInitialRanks(otherStatuses) : otherStatuses

  const previousStatus = afterId === null ? undefined : orderedStatuses[afterIndex]
  const nextStatus = orderedStatuses[afterIndex + 1]

  const rank = rankBetween(previousStatus?.rank ?? null, nextStatus?.rank ?? null)
  const renumbered = hasTie ? orderedStatuses : []

  return { rank, renumbered }
}
