import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import type { DeleteStatusControlProps } from '../../types'
import { DeleteStatusDialogContent } from '../delete-status-dialog-content'
import { StatusActionButton } from '../status-action-button'

export function DeleteStatusControl({ status }: DeleteStatusControlProps) {
  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <StatusActionButton
        icon={Trash2}
        label={t('statuses.actions.remove', { name: status.name })}
        onClick={() => setIsOpen(true)}
      />
      <Dialog
        title={t('statuses.delete.title')}
        closeLabel={t('shell.close')}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      >
        <DeleteStatusDialogContent
          status={status}
          onDeleted={() => setIsOpen(false)}
        />
      </Dialog>
    </>
  )
}
