import type { CreateTaskRequest } from '@atrium/shared'
import { CREATE_TASK_DEFAULT_VALUES } from '../../constants'
import type { SubtaskFormValues } from '../../types'
import { toCreateTaskRequest } from '../to-create-task-request'

export function toCreateSubtaskRequest(
  { title }: SubtaskFormValues,
  parentId: string,
  statusId: string,
): CreateTaskRequest {
  const request = toCreateTaskRequest({
    ...CREATE_TASK_DEFAULT_VALUES,
    title,
    statusId,
  })

  return { ...request, parentId }
}
