import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Dialog } from '@atrium/ui'
import { CreateStatusForm } from '../create-status-form'

export function CreateStatusControl() {
  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button variant="secondary" onClick={() => setIsOpen(true)}>
        {t('statuses.create.label')}
      </Button>
      <Dialog
        title={t('statuses.create.title')}
        closeLabel={t('shell.close')}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      >
        <CreateStatusForm onCreated={() => setIsOpen(false)} />
      </Dialog>
    </>
  )
}
