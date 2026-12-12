import type { CreateTaskTemplateRequest } from '@atrium/shared'
import { parseEstimate, parsePoints } from '@features/tasks'
import type { TaskTemplateFormValues } from '../../types'

export function toTaskTemplateRequest(
  values: TaskTemplateFormValues,
): CreateTaskTemplateRequest {
  const { name, titlePrefix, description, priority } = values

  const parsedEstimate = parseEstimate(values.estimate)

  const estimateMinutes = parsedEstimate.isValid ? parsedEstimate.minutes : null
  const points = parsePoints(values.points)
  const labelIds = [...values.labelIds]

  return {
    name,
    titlePrefix,
    description,
    labelIds,
    priority,
    estimateMinutes,
    points,
  }
}
