import type { Status } from '@atrium/shared'

export function moveStatusAfter(
  statuses: readonly Status[],
  statusId: string,
  afterId: string | null,
) {
  const status = statuses.find(({ id }) => id === statusId)

  if (!status) return [...statuses]

  const rest = statuses.filter(({ id }) => id !== statusId)
  const index = afterId === null ? 0 : rest.findIndex(({ id }) => id === afterId) + 1

  return [...rest.slice(0, index), status, ...rest.slice(index)]
}
