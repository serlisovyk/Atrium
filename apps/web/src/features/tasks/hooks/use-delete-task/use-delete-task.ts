import { useWorkspace } from '@features/workspaces'
import { useDeleteTaskMutation } from '../../queries'
import type { DeleteTaskButtonProps } from '../../types'
import { useCloseTaskDialog } from '../use-close-task-dialog'

export function useDeleteTask({ task, projectKey }: DeleteTaskButtonProps) {
  const { slug } = useWorkspace()

  const { deleteTask, isError: isFailed } = useDeleteTaskMutation(slug, projectKey)

  const close = useCloseTaskDialog()

  const removeAndClose = async () => {
    try {
      await deleteTask(task.number)
    } catch {
      return
    }

    close()
  }

  const remove = () => {
    void removeAndClose()
  }

  return { isFailed, remove }
}
