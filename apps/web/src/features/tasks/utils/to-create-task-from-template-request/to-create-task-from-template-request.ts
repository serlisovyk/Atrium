import type { CreateTaskFromTemplateRequest } from '@atrium/shared'
import type { TemplateTaskFormValues } from '../../types'
import { parseEstimate } from '../parse-estimate'
import { parsePoints } from '../parse-points'

export function toCreateTaskFromTemplateRequest(
  values: TemplateTaskFormValues,
): CreateTaskFromTemplateRequest {
  const { title, description, statusId, assigneeId, priority, dueDate } = values

  const parsedEstimate = parseEstimate(values.estimate)

  const estimateMinutes = parsedEstimate.isValid ? parsedEstimate.minutes : null
  const points = parsePoints(values.points)
  const labelIds = [...values.labelIds]

  return {
    title,
    description,
    statusId,
    assigneeId: assigneeId === '' ? null : assigneeId,
    dueDate: dueDate === '' ? null : dueDate,
    estimateMinutes,
    priority,
    points,
    labelIds,
  }
}
