import type { Task } from '@atrium/shared'
import type { TaskTextFieldName } from './task-text-field-name.types'

export interface UseTaskTextFieldProps {
  task: Task
  projectKey: string
  name: TaskTextFieldName
  canEdit: boolean
  isUploadRunning?: (key: string) => boolean
}
