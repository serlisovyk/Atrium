import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Dialog } from '@atrium/ui'
import type { CreateSprintControlProps } from '../../types'
import { CreateSprintForm } from '../create-sprint-form'

export function CreateSprintControl({ projectKey }: CreateSprintControlProps) {
  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button variant="secondary" onClick={() => setIsOpen(true)}>
        {t('sprints.create.label')}
      </Button>
      <Dialog
        title={t('sprints.create.title')}
        closeLabel={t('shell.close')}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      >
        <CreateSprintForm
          projectKey={projectKey}
          onCreated={() => setIsOpen(false)}
        />
      </Dialog>
    </>
  )
}
