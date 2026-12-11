import type { Sprint, UpdateSprintRequest } from '@atrium/shared'
import type { StartSprintFormValues } from '../../types'

export function toSprintChanges(
  values: StartSprintFormValues,
  sprint: Sprint,
): UpdateSprintRequest {
  const { goal, startDate, endDate } = values

  const start = startDate === '' ? null : startDate
  const end = endDate === '' ? null : endDate

  return {
    ...(goal !== sprint.goal && { goal }),
    ...(start !== sprint.startDate && { startDate: start }),
    ...(end !== sprint.endDate && { endDate: end }),
  }
}
