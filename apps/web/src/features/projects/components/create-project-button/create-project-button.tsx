import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { MANAGER_ROLES, useWorkspace } from '@features/workspaces'
import { CreateProjectDialog } from '../create-project-dialog'

export function CreateProjectButton() {
  const { t } = useTranslation()

  const { role } = useWorkspace()

  const [isOpen, setIsOpen] = useState(false)

  if (!MANAGER_ROLES.includes(role)) return

  return (
    <>
      <Button variant="primary" onClick={() => setIsOpen(true)}>
        {t('projects.create.title')}
      </Button>
      <CreateProjectDialog isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  )
}
