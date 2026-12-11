import type { CreateSprintRequest } from '@atrium/shared'
import type { SprintFormValues } from '../../types'

export function toSprintRequest(values: SprintFormValues): CreateSprintRequest {
  const { name, goal, startDate, endDate } = values

  const nameValue = name === '' ? undefined : name
  const start = startDate === '' ? null : startDate
  const end = endDate === '' ? null : endDate

  return { name: nameValue, goal, startDate: start, endDate: end }
}
