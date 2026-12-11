import type { CreateTaskRequest } from '@atrium/shared'
import type { CreateTaskFormValues } from '../../types'
import { parseEstimate } from '../parse-estimate'

export function toCreateTaskRequest(
  values: CreateTaskFormValues,
): CreateTaskRequest {
  const { title, statusId, assigneeId, priority, dueDate, estimate } = values

  const parsedEstimate = parseEstimate(estimate)

  const estimateMinutes = parsedEstimate.isValid ? parsedEstimate.minutes : null

  return {
    title,
    description: '',
    statusId,
    assigneeId: assigneeId === '' ? null : assigneeId,
    dueDate: dueDate === '' ? null : dueDate,
    estimateMinutes,
    priority,
    points: null,
    sprintId: null,
    parentId: null,
  }
}
