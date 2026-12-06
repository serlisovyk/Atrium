import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { LogoutAllConfirm } from '../logout-all-confirm'
import type { LogoutAllDialogProps } from '../../types'

export function LogoutAllDialog({ isOpen, onClose }: LogoutAllDialogProps) {
  const { t } = useTranslation()

  return (
    <Dialog
      title={t('auth.sessions.dialogTitle')}
      closeLabel={t('shell.close')}
      isOpen={isOpen}
      onClose={onClose}
    >
      <LogoutAllConfirm onCancel={onClose} />
    </Dialog>
  )
}
