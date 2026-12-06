import { useTranslation } from 'react-i18next'
import { banUserRequestSchema } from '@atrium/shared'
import { Dialog } from '@atrium/ui'
import { Form } from '@shared/forms'
import { BAN_DEFAULT_VALUES, BAN_FIELDS } from '../../constants'
import { useBanUserMutation } from '../../queries'
import type { BanUserDialogProps } from '../../types'

export function BanUserDialog({ user, isOpen, onClose }: BanUserDialogProps) {
  const { t } = useTranslation()

  const { banUser } = useBanUserMutation()

  return (
    <Dialog
      title={t('admin.users.ban.title', { name: user.name })}
      closeLabel={t('shell.close')}
      isOpen={isOpen}
      onClose={onClose}
    >
      <Form
        schema={banUserRequestSchema}
        defaultValues={BAN_DEFAULT_VALUES}
        fields={BAN_FIELDS}
        submitLabel="admin.ban.submit"
        onSubmit={(request) => banUser({ userId: user.id, request })}
        onSuccess={onClose}
      />
    </Dialog>
  )
}
