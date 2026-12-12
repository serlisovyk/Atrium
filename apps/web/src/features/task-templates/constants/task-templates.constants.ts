import { TASK_PRIORITY } from '@atrium/shared'
import { NO_POINTS_VALUE } from '@features/tasks'
import type { TaskTemplateFormValues } from '../types'

export const CREATE_TASK_TEMPLATE_DEFAULT_VALUES: TaskTemplateFormValues = {
  name: '',
  titlePrefix: '',
  description: '',
  labelIds: [],
  priority: TASK_PRIORITY.NONE,
  estimate: '',
  points: NO_POINTS_VALUE,
}
