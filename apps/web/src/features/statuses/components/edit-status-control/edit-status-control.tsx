import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { ActionButton } from '@shared/components/action-button'
import type { EditStatusControlProps } from '../../types'
import { UpdateStatusForm } from '../update-status-form'

export function EditStatusControl({ status }: EditStatusControlProps) {
  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <ActionButton
        icon={Pencil}
        label={t('statuses.actions.edit', { name: status.name })}
        onClick={() => setIsOpen(true)}
      />
      <Dialog
        title={t('statuses.update.title')}
        closeLabel={t('shell.close')}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      >
        <UpdateStatusForm status={status} onUpdated={() => setIsOpen(false)} />
      </Dialog>
    </>
  )
}
