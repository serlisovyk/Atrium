import { useTranslation } from 'react-i18next'
import { useWorkspace } from '@features/workspaces'
import { useProjectsQuery } from '../../queries'
import { buildCreateProjectFields } from '../../utils'

export function useCreateProjectFields() {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { projects } = useProjectsQuery(slug)

  return buildCreateProjectFields(projects ?? [], t('projects.options.archived'))
}
