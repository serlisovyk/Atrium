import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { CreateWorkspaceForm } from '../create-workspace-form'
import type { CreateWorkspaceDialogProps } from '../../types'

export function CreateWorkspaceDialog({
  isOpen,
  onClose,
}: CreateWorkspaceDialogProps) {
  const { t } = useTranslation()

  return (
    <Dialog
      title={t('workspaces.switcher.create')}
      closeLabel={t('shell.close')}
      isOpen={isOpen}
      onClose={onClose}
    >
      <CreateWorkspaceForm onCreated={onClose} />
    </Dialog>
  )
}
