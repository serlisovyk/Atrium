import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import type { DeleteAccountDialogProps } from '../../types'
import { DeleteAccountForm } from '../delete-account-form'

export function DeleteAccountDialog({ isOpen, onClose }: DeleteAccountDialogProps) {
  const { t } = useTranslation()

  return (
    <Dialog
      title={t('auth.deleteAccount.dialogTitle')}
      size="narrow"
      closeLabel={t('shell.close')}
      isOpen={isOpen}
      onClose={onClose}
    >
      <DeleteAccountForm />
    </Dialog>
  )
}
