import { useTranslation } from 'react-i18next'
import { useWorkspace } from '@features/workspaces'
import { StatusesHint } from '../../components/statuses-hint'
import { useProjectsQuery } from '../../queries'
import { buildCreateProjectFields } from '../../utils'

export function useCreateProjectFields() {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { projects } = useProjectsQuery(slug)

  return buildCreateProjectFields(projects ?? [], {
    archivedLabel: t('projects.options.archived'),
    sameAsProject: (project) => t('projects.create.sameAsProject', { project }),
    hintComponent: StatusesHint,
  })
}
