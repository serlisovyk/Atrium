import type { Task } from '@atrium/shared'
import type { TaskFieldName } from './task-field-name.types'

export interface UseTaskFieldProps {
  task: Task
  projectKey: string
  name: TaskFieldName
  restoredValue?: string
  onSaved?: () => void
}
