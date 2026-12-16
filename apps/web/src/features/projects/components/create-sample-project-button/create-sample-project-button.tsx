import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { MANAGER_ROLES, useWorkspace } from '@features/workspaces'
import { useCreateSampleProject } from '../../hooks'

export function CreateSampleProjectButton() {
  const { t } = useTranslation()

  const { role } = useWorkspace()

  const { create, isPending } = useCreateSampleProject()

  if (!MANAGER_ROLES.includes(role)) return

  return (
    <Button variant="secondary" disabled={isPending} onClick={create}>
      {t('projects.sample.create')}
    </Button>
  )
}
