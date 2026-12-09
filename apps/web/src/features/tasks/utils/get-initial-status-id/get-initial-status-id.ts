import type { Status } from '@atrium/shared'
import { getDefaultStatusId } from '../get-default-status-id'

export function getInitialStatusId(
  statuses: readonly Status[],
  presetStatusId: string | null,
) {
  const isKnown = statuses.some(({ id }) => id === presetStatusId)

  return isKnown && presetStatusId ? presetStatusId : getDefaultStatusId(statuses)
}
