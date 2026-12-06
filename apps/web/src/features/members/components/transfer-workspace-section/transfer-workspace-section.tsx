import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { Button } from '@atrium/ui'
import { useWorkspace } from '@features/workspaces'
import { TransferWorkspaceDialog } from '../transfer-workspace-dialog'
import styles from './transfer-workspace-section.module.css'

export function TransferWorkspaceSection() {
  const { t } = useTranslation()

  const headingId = useId()

  const { role } = useWorkspace()

  const [isOpen, setIsOpen] = useState(false)

  const canTransfer = role === WORKSPACE_ROLE.OWNER

  if (!canTransfer) return

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('members.transfer.sectionTitle')}
      </h2>
      <p className={styles.hint}>{t('members.transfer.hint')}</p>
      <Button variant="secondary" onClick={() => setIsOpen(true)}>
        {t('members.transfer.label')}
      </Button>
      <TransferWorkspaceDialog isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </section>
  )
}
