import { useWorkspace } from '@features/workspaces'
import { useSetTaskSaved } from '../../hooks'
import type { SaveTaskButtonProps } from '../../types'
import { SaveButton } from '../save-button'

export function SaveTaskButton({ task, projectKey }: SaveTaskButtonProps) {
  const { slug } = useWorkspace()

  const { setSaved } = useSetTaskSaved(slug, projectKey)

  return (
    <SaveButton
      isSaved={task.isSaved}
      onToggle={() => setSaved(task.id, !task.isSaved)}
    />
  )
}
