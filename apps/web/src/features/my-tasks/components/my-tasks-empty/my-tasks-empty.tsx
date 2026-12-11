import { useTranslation } from 'react-i18next'
import { EmptyState } from '@atrium/ui'
import { ButtonLink } from '@shared/components/button-link'
import { ROUTES } from '@shared/config'
import { useWorkspace } from '@features/workspaces'

export function MyTasksEmpty() {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  return (
    <EmptyState
      title={t('myTasks.empty.title')}
      description={t('myTasks.empty.description')}
      action={
        <ButtonLink to={ROUTES.PROJECTS} params={{ slug }} variant="secondary">
          {t('myTasks.empty.action')}
        </ButtonLink>
      }
    />
  )
}
