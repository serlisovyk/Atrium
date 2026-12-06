import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { DeleteWorkspaceForm } from '../delete-workspace-form'
import { useWorkspace } from '../../hooks'
import type { DeleteWorkspaceDialogProps } from '../../types'
import styles from './delete-workspace-dialog.module.css'

export function DeleteWorkspaceDialog({
  isOpen,
  onClose,
}: DeleteWorkspaceDialogProps) {
  const { t } = useTranslation()

  const { name } = useWorkspace()

  return (
    <Dialog
      title={t('workspaces.delete.title')}
      closeLabel={t('shell.close')}
      isOpen={isOpen}
      onClose={onClose}
    >
      <div className={styles.content}>
        <p>{t('workspaces.delete.description', { name })}</p>
        <DeleteWorkspaceForm />
      </div>
    </Dialog>
  )
}
