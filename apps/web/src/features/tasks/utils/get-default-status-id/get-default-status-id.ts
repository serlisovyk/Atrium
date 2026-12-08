import { STATUS_CATEGORY, type Status } from '@atrium/shared'

export function getDefaultStatusId(statuses: readonly Status[]) {
  const defaultStatus =
    statuses.find(({ category }) => category === STATUS_CATEGORY.UNSTARTED) ??
    statuses[0]

  return defaultStatus?.id ?? ''
}
