import { useTranslation } from 'react-i18next'
import { useLabelsQuery } from '@features/labels'
import { useStatusesQuery } from '@features/tasks'
import { useWorkspace } from '@features/workspaces'
import type { ProjectStatusesHintProps } from '../../types'

export function ProjectStatusesHint({ projectKey }: ProjectStatusesHintProps) {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { statuses, isError: areStatusesFailed } = useStatusesQuery(slug, projectKey)
  const { labels, isError: areLabelsFailed } = useLabelsQuery(slug, projectKey)

  if (areStatusesFailed || areLabelsFailed) {
    return t('projects.statusesHint.loadError')
  }

  if (!statuses || !labels) return t('projects.statusesHint.loading')

  return t('projects.statusesHint.project', {
    statuses: statuses.map(({ name }) => name).join(', '),
    count: labels.length,
  })
}
