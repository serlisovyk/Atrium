import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { ActionButton } from '@shared/components/action-button'
import type { EditTaskTemplateControlProps } from '../../types'
import { UpdateTaskTemplateForm } from '../update-task-template-form'

export function EditTaskTemplateControl({ template }: EditTaskTemplateControlProps) {
  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <ActionButton
        icon={Pencil}
        label={t('taskTemplates.actions.edit', { name: template.name })}
        onClick={() => setIsOpen(true)}
      />
      <Dialog
        title={t('taskTemplates.update.title')}
        closeLabel={t('shell.close')}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      >
        <UpdateTaskTemplateForm
          template={template}
          onUpdated={() => setIsOpen(false)}
        />
      </Dialog>
    </>
  )
}
