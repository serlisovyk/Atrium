import {
  OPEN_STATUS_CATEGORIES,
  type Status,
  type StatusCategory,
} from '@atrium/shared'

const OPEN_CATEGORIES: readonly StatusCategory[] = OPEN_STATUS_CATEGORIES

export function getOpenStatusIds(statuses: readonly Status[]) {
  const openStatuses = statuses.filter(({ category }) => {
    return OPEN_CATEGORIES.includes(category)
  })

  const openStatusIds = openStatuses.map(({ id }) => id)

  return openStatusIds
}
