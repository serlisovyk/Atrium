import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { Button } from '@atrium/ui'
import { useWorkspace } from '@features/workspaces'
import { DeleteProjectDialog } from '../delete-project-dialog'
import styles from './delete-project-control.module.css'

export function DeleteProjectControl() {
  const { t } = useTranslation()

  const { role } = useWorkspace()

  const [isOpen, setIsOpen] = useState(false)

  const canDelete = role === WORKSPACE_ROLE.OWNER

  if (!canDelete) return

  return (
    <div className={styles.control}>
      <p className={styles.hint}>{t('projects.delete.hint')}</p>
      <Button variant="secondary" onClick={() => setIsOpen(true)}>
        {t('projects.delete.label')}
      </Button>
      <DeleteProjectDialog isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </div>
  )
}
