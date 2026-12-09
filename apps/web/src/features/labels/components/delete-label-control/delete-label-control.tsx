import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '@atrium/ui'
import { ActionButton } from '@shared/components/action-button'
import type { DeleteLabelControlProps } from '../../types'

export function DeleteLabelControl({ label, onDelete }: DeleteLabelControlProps) {
  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <ActionButton
        icon={Trash2}
        label={t('labels.actions.remove', { name: label.name })}
        onClick={() => setIsOpen(true)}
      />
      <ConfirmDialog
        title={t('labels.delete.title')}
        description={t('labels.delete.description', { name: label.name })}
        confirmLabel={t('labels.delete.confirm')}
        cancelLabel={t('common.cancel')}
        closeLabel={t('shell.close')}
        isOpen={isOpen}
        onConfirm={onDelete}
        onClose={() => setIsOpen(false)}
      />
    </>
  )
}
