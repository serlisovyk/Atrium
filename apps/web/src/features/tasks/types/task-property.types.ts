import type { Task } from '@atrium/shared'
import type { FormFieldConfig } from '@shared/forms'
import type { TaskFormValues } from './task-form-values.types'

export interface TaskPropertyProps {
  task: Task
  projectKey: string
  field: FormFieldConfig<TaskFormValues>
}
