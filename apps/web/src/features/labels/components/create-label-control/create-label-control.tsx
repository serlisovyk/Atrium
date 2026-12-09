import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Dialog } from '@atrium/ui'
import { CreateLabelForm } from '../create-label-form'

export function CreateLabelControl() {
  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button variant="secondary" onClick={() => setIsOpen(true)}>
        {t('labels.create.label')}
      </Button>
      <Dialog
        title={t('labels.create.title')}
        closeLabel={t('shell.close')}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      >
        <CreateLabelForm onCreated={() => setIsOpen(false)} />
      </Dialog>
    </>
  )
}
