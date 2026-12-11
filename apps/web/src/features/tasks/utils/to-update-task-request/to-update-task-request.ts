import type { Task, UpdateTaskRequest } from '@atrium/shared'
import type { TaskFormValues } from '../../types'
import { parseEstimate } from '../parse-estimate'

const UPDATE_FIELDS = [
  'title',
  'description',
  'statusId',
  'assigneeId',
  'dueDate',
  'estimateMinutes',
  'priority',
] as const

export function toUpdateTaskRequest(
  values: TaskFormValues,
  task: Task,
): UpdateTaskRequest {
  const parsedEstimate = parseEstimate(values.estimate)

  const next: Required<
    Omit<UpdateTaskRequest, 'parentId' | 'labelIds' | 'points' | 'sprintId'>
  > = {
    title: values.title,
    description: values.description,
    statusId: values.statusId,
    assigneeId: values.assigneeId === '' ? null : values.assigneeId,
    dueDate: values.dueDate === '' ? null : values.dueDate,
    estimateMinutes: parsedEstimate.isValid ? parsedEstimate.minutes : null,
    priority: values.priority,
  }

  const changed = UPDATE_FIELDS.filter((field) => next[field] !== task[field])

  return Object.fromEntries(changed.map((field) => [field, next[field]]))
}
