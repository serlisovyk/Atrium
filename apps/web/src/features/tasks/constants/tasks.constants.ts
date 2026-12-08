import { TASK_PRIORITY, WORKSPACE_ROLE, type WorkspaceRole } from '@atrium/shared'
import type { FormFieldOption } from '@shared/forms'
import type { CreateTaskFormValues } from '../types'

export const MINUTES_PER_HOUR = 60

export const ESTIMATE_PATTERN =
  /^(?=\d)(?:(\d+)\s*(?:h|г)\s*)?(?:(\d+)\s*(?:m|хв)\s*)?$/iu

export const TASK_EDITOR_ROLES: readonly WorkspaceRole[] = [
  WORKSPACE_ROLE.OWNER,
  WORKSPACE_ROLE.ADMIN,
  WORKSPACE_ROLE.MEMBER,
]

export const UNASSIGNED_VALUE = ''

export const TASK_PRIORITY_OPTIONS = Object.values(
  TASK_PRIORITY,
).map<FormFieldOption>((priority) => ({
  value: priority,
  label: `tasks.options.priority.${priority}`,
}))

export const CREATE_TASK_DEFAULT_VALUES: CreateTaskFormValues = {
  title: '',
  statusId: '',
  assigneeId: UNASSIGNED_VALUE,
  priority: TASK_PRIORITY.NONE,
  dueDate: '',
  estimate: '',
}
