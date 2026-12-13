import type { Status, StatusCategory } from '@atrium/shared'

export function findColumnStatus(
  statuses: readonly Status[],
  categories: readonly StatusCategory[],
) {
  for (const category of categories) {
    const status = statuses.find((candidate) => candidate.category === category)

    if (status) return status
  }
}
