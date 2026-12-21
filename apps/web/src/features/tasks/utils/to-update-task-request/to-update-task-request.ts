import type { Task, UpdateTaskRequest } from '@atrium/shared'
import type { TaskFormValues } from '../../types'
import { parseEstimate } from '../parse-estimate'
import { parsePoints } from '../parse-points'

const UPDATE_FIELDS = [
  'title',
  'description',
  'statusId',
  'assigneeId',
  'dueDate',
  'estimateMinutes',
  'priority',
  'points',
  'sprintId',
] as const

export function toUpdateTaskRequest(
  values: TaskFormValues,
  task: Task,
): UpdateTaskRequest {
  const parsedEstimate = parseEstimate(values.estimate)

  const next: Required<
    Omit<UpdateTaskRequest, 'parentId' | 'labelIds' | 'expectedUpdatedAt'>
  > = {
    title: values.title,
    description: values.description,
    statusId: values.statusId,
    assigneeId: values.assigneeId === '' ? null : values.assigneeId,
    dueDate: values.dueDate === '' ? null : values.dueDate,
    estimateMinutes: parsedEstimate.isValid ? parsedEstimate.minutes : null,
    priority: values.priority,
    points: parsePoints(values.points),
    sprintId: values.sprintId === '' ? null : values.sprintId,
  }

  const changed = UPDATE_FIELDS.filter((field) => next[field] !== task[field])

  return Object.fromEntries(changed.map((field) => [field, next[field]]))
}
