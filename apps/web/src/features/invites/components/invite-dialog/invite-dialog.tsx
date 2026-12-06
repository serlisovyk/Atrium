import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { InviteDialogContent } from '../invite-dialog-content'
import type { InviteDialogProps } from '../../types'

export function InviteDialog({ isOpen, onClose }: InviteDialogProps) {
  const { t } = useTranslation()

  return (
    <Dialog
      title={t('invites.dialog.title')}
      closeLabel={t('shell.close')}
      isOpen={isOpen}
      onClose={onClose}
    >
      <InviteDialogContent onClose={onClose} />
    </Dialog>
  )
}
