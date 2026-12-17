import { Link } from '@tanstack/react-router'
import { Badge } from '@atrium/ui'
import { ROUTES } from '@shared/config'
import { useSetProjectSaved } from '../../hooks'
import type { SavedProjectItemProps } from '../../types'
import { SavedRow } from '../saved-row'

export function SavedProjectItem({ item }: SavedProjectItemProps) {
  const { project, workspace } = item

  const { setSaved } = useSetProjectSaved(workspace.slug, project.key)

  return (
    <SavedRow
      link={
        <Link
          to={ROUTES.PROJECT}
          params={{ slug: workspace.slug, key: project.key }}
        >
          <Badge>{project.key}</Badge> <span>{project.name}</span>
        </Link>
      }
      context={workspace.name}
      name={project.name}
      onRemove={() => setSaved(project.id, false)}
    />
  )
}
