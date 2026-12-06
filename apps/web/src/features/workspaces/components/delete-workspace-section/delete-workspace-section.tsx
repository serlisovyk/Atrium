import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { Button } from '@atrium/ui'
import { DeleteWorkspaceDialog } from '../delete-workspace-dialog'
import { useWorkspace } from '../../hooks'
import styles from './delete-workspace-section.module.css'

export function DeleteWorkspaceSection() {
  const { t } = useTranslation()

  const headingId = useId()

  const { role } = useWorkspace()

  const [isOpen, setIsOpen] = useState(false)

  const canDelete = role === WORKSPACE_ROLE.OWNER

  if (!canDelete) return

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('workspaces.delete.sectionTitle')}
      </h2>
      <p className={styles.hint}>{t('workspaces.delete.hint')}</p>
      <Button variant="secondary" onClick={() => setIsOpen(true)}>
        {t('workspaces.delete.label')}
      </Button>
      <DeleteWorkspaceDialog isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </section>
  )
}
