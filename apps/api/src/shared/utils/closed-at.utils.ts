import { CLOSED_STATUS_CATEGORIES, type StatusCategory } from '@atrium/shared'

export function isClosedCategory(category: StatusCategory): boolean {
  const closedCategories: readonly StatusCategory[] = CLOSED_STATUS_CATEGORIES

  return closedCategories.includes(category)
}

export function toClosedAt(
  category: StatusCategory,
  closedAt: Date | null,
  now: Date,
): Date | null {
  if (!isClosedCategory(category)) return null

  return closedAt ?? now
}
