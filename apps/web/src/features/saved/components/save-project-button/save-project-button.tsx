import { useWorkspace } from '@features/workspaces'
import { useSetProjectSaved } from '../../hooks'
import type { SaveProjectButtonProps } from '../../types'
import { SaveButton } from '../save-button'

export function SaveProjectButton({ project }: SaveProjectButtonProps) {
  const { slug } = useWorkspace()

  const { setSaved } = useSetProjectSaved(slug, project.key)

  return (
    <SaveButton
      isSaved={project.isSaved}
      onToggle={() => setSaved(project.id, !project.isSaved)}
    />
  )
}
