import type { Task } from '@atrium/shared'
import type { DraftBase } from '@shared/drafts'
import type { TaskFieldName } from './task-field-name.types'

export interface UseTaskFieldProps {
  task: Task
  projectKey: string
  name: TaskFieldName
  restoredValue?: string
  restoredBase?: DraftBase
  onSaved?: () => void
  isUploadRunning?: (key: string) => boolean
}
