import type { LabelRef } from '@shared/types'

export function toDistinctIds(
  ids: readonly (string | null | undefined)[],
): string[] {
  const present = ids.filter((id) => id !== null && id !== undefined)

  return [...new Set(present)]
}

export function toLabelIds(labels: readonly LabelRef[]): string[] {
  return labels.map(({ labelId }) => labelId).toSorted()
}
