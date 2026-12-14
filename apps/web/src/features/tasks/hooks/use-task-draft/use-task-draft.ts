import type { Task } from '@atrium/shared'
import { useSessionQuery } from '@features/auth'
import { getDraftKey, useDraft } from '@shared/drafts'
import type { TaskDraftField } from '../../types'

export function useTaskDraft(task: Task, field: TaskDraftField) {
  const { user } = useSessionQuery()

  return useDraft(getDraftKey(user?.id ?? '', `${task.id}.${field}`))
}
