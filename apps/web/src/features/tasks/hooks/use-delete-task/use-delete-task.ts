import { useWorkspace } from '@features/workspaces'
import { useDeleteTaskMutation } from '../../queries'
import type { DeleteTaskButtonProps } from '../../types'
import { useCloseTaskDialog } from '../use-close-task-dialog'

export function useDeleteTask({ task, projectKey }: DeleteTaskButtonProps) {
  const { slug } = useWorkspace()

  const { deleteTask, isError: isFailed } = useDeleteTaskMutation(slug, projectKey)

  const close = useCloseTaskDialog()

  const remove = () => {
    deleteTask(task.number, { onSuccess: close })
  }

  return { isFailed, remove }
}
