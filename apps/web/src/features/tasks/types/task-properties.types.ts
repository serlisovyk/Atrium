import type { Task } from '@atrium/shared'
import type { FormFieldConfig } from '@shared/forms'
import type { TaskAccess } from './task-access.types'
import type { TaskFormValues } from './task-form-values.types'

export interface TaskPropertiesProps {
  task: Task
  projectKey: string
  isArchived: boolean
  access: TaskAccess
  fields: readonly FormFieldConfig<TaskFormValues>[]
  subtaskCount: number
}
