import type { Label } from '@atrium/shared'

export function keepKnownLabelIds(
  labelIds: readonly string[],
  labels: readonly Label[],
) {
  return labelIds.filter((id) => labels.some((label) => label.id === id))
}
