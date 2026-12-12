import type { CreateTaskRequest } from '@atrium/shared'
import type { TemplateTaskFormValues } from '../../types'
import { parseEstimate } from '../parse-estimate'
import { parsePoints } from '../parse-points'

export function toCreateTaskRequest(
  values: TemplateTaskFormValues,
): CreateTaskRequest {
  const { title, description, statusId, assigneeId, priority, dueDate } = values
  const { sprintId } = values

  const parsedEstimate = parseEstimate(values.estimate)

  const estimateMinutes = parsedEstimate.isValid ? parsedEstimate.minutes : null

  return {
    title,
    description,
    statusId,
    assigneeId: assigneeId === '' ? null : assigneeId,
    dueDate: dueDate === '' ? null : dueDate,
    estimateMinutes,
    priority,
    points: parsePoints(values.points),
    sprintId: sprintId === '' ? null : sprintId,
    parentId: null,
    labelIds: [...values.labelIds],
  }
}
