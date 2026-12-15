import { useTranslation } from 'react-i18next'
import { useShowToast, useShowToastWithAction } from '@shared/toast'
import { useWorkspace } from '@features/workspaces'
import { UNDO_DELETE_DURATION } from '../../constants'
import { useDeleteTaskMutation, useRestoreTaskMutation } from '../../queries'
import type { DeleteTaskButtonProps } from '../../types'
import { useCloseTaskDialog } from '../use-close-task-dialog'

export function useDeleteTask({ task, projectKey }: DeleteTaskButtonProps) {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const showToast = useShowToast()
  const showToastWithAction = useShowToastWithAction()

  const { deleteTask, isError: isFailed } = useDeleteTaskMutation(slug, projectKey)
  const { restoreTask } = useRestoreTaskMutation(slug, projectKey)

  const close = useCloseTaskDialog()

  const undo = () => {
    restoreTask(task.number).catch(() => {
      showToast(t('tasks.delete.undoError'))
    })
  }

  const removeAndClose = async () => {
    try {
      await deleteTask(task.number)
    } catch {
      return
    }

    close()
    showToastWithAction(t('tasks.delete.deleted', { key: task.key }), {
      label: t('tasks.delete.undo'),
      duration: UNDO_DELETE_DURATION,
      onClick: undo,
    })
  }

  const remove = () => {
    void removeAndClose()
  }

  return { isFailed, remove }
}
