import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { TransferWorkspaceForm } from '../transfer-workspace-form'
import type { TransferWorkspaceDialogProps } from '../../types'

export function TransferWorkspaceDialog({
  isOpen,
  onClose,
}: TransferWorkspaceDialogProps) {
  const { t } = useTranslation()

  return (
    <Dialog
      title={t('members.transfer.title')}
      closeLabel={t('shell.close')}
      isOpen={isOpen}
      onClose={onClose}
    >
      <TransferWorkspaceForm onCancel={onClose} />
    </Dialog>
  )
}
