import { WORKSPACE_ROLE } from '@atrium/shared'

export const TASK_TEMPLATE_NOT_FOUND_MESSAGE = 'Task template not found'

export const TASK_TEMPLATE_NAME_TAKEN_MESSAGE =
  'A task template with this name already exists'

export const TASK_TEMPLATE_LABELS_INVALID_MESSAGE =
  'Every label must be a label of this project'

export const TASK_TEMPLATE_TITLE_TOO_LONG_MESSAGE =
  'The title with the prefix of the template is too long'

export const TASK_TEMPLATE_MANAGER_ROLES = [
  WORKSPACE_ROLE.OWNER,
  WORKSPACE_ROLE.ADMIN,
] as const

export const TASK_TEMPLATE_CREATOR_ROLES = [
  WORKSPACE_ROLE.OWNER,
  WORKSPACE_ROLE.ADMIN,
  WORKSPACE_ROLE.MEMBER,
] as const

export const TASK_TEMPLATE_ORDER = [{ nameKey: 'asc' }, { id: 'asc' }] as const

export const TASK_TEMPLATE_SELECT = {
  id: true,
  name: true,
  titlePrefix: true,
  description: true,
  priority: true,
  estimateMinutes: true,
  points: true,
  labels: { select: { labelId: true } },
} as const

export const TASK_TEMPLATE_BUS_EVENT = {
  CREATED: 'task-template.created',
  UPDATED: 'task-template.updated',
  DELETED: 'task-template.deleted',
} as const
