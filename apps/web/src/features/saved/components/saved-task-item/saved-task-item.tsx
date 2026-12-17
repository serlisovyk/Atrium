import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Badge } from '@atrium/ui'
import { ROUTES } from '@shared/config'
import { useSetTaskSaved } from '../../hooks'
import type { SavedTaskItemProps } from '../../types'
import { SavedRow } from '../saved-row'

export function SavedTaskItem({ item }: SavedTaskItemProps) {
  const { task, workspace } = item

  const { t } = useTranslation()

  const { setSaved } = useSetTaskSaved(workspace.slug, task.project.key)

  return (
    <SavedRow
      link={
        <Link
          to={ROUTES.TASK}
          params={{
            slug: workspace.slug,
            key: task.project.key,
            number: String(task.number),
          }}
        >
          <Badge>{task.key}</Badge> <span>{task.title}</span>
        </Link>
      }
      context={t('saved.context', {
        project: task.project.name,
        workspace: workspace.name,
      })}
      name={task.title}
      onRemove={() => setSaved(task.id, false)}
    />
  )
}
