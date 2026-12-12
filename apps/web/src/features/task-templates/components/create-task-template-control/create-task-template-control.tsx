import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Dialog } from '@atrium/ui'
import { CreateTaskTemplateForm } from '../create-task-template-form'

export function CreateTaskTemplateControl() {
  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button variant="secondary" onClick={() => setIsOpen(true)}>
        {t('taskTemplates.create.label')}
      </Button>
      <Dialog
        title={t('taskTemplates.create.title')}
        closeLabel={t('shell.close')}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      >
        <CreateTaskTemplateForm onCreated={() => setIsOpen(false)} />
      </Dialog>
    </>
  )
}
