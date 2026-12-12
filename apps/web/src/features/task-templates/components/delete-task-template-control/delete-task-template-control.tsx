import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '@atrium/ui'
import { ActionButton } from '@shared/components/action-button'
import type { DeleteTaskTemplateControlProps } from '../../types'

export function DeleteTaskTemplateControl({
  template,
  onDelete,
}: DeleteTaskTemplateControlProps) {
  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <ActionButton
        icon={Trash2}
        label={t('taskTemplates.actions.remove', { name: template.name })}
        onClick={() => setIsOpen(true)}
      />
      <ConfirmDialog
        title={t('taskTemplates.delete.title')}
        description={t('taskTemplates.delete.description', { name: template.name })}
        confirmLabel={t('taskTemplates.delete.confirm')}
        cancelLabel={t('common.cancel')}
        closeLabel={t('shell.close')}
        isOpen={isOpen}
        onConfirm={onDelete}
        onClose={() => setIsOpen(false)}
      />
    </>
  )
}
