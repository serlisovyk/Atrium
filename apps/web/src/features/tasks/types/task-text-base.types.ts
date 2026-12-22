import type { DraftBase } from '@shared/drafts'
import type { TaskTextFieldName } from './task-text-field-name.types'

export interface TaskTextBase extends DraftBase {
  field: TaskTextFieldName
}
