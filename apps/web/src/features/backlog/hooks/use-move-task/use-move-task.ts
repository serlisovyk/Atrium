import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Task } from '@atrium/shared'
import { useShowToast } from '@shared/toast'
import { useUpdateTaskMutation } from '@features/tasks'
import { useWorkspace } from '@features/workspaces'

export function useMoveTask(projectKey: string) {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const showToast = useShowToast()

  const { updateTask } = useUpdateTaskMutation(slug, projectKey)

  const [movedTaskId, setMovedTaskId] = useState<string | null>(null)

  const moveTask = (task: Task, sprintId: string | null) => {
    updateTask({ number: task.number, request: { sprintId } })
      .then(() => setMovedTaskId(task.id))
      .catch(() => showToast(t('backlog.moveFailed')))
  }

  return { moveTask, movedTaskId }
}
