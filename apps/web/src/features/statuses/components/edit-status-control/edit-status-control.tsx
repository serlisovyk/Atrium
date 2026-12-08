import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import type { EditStatusControlProps } from '../../types'
import { StatusActionButton } from '../status-action-button'
import { UpdateStatusForm } from '../update-status-form'

export function EditStatusControl({ status }: EditStatusControlProps) {
  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <StatusActionButton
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
