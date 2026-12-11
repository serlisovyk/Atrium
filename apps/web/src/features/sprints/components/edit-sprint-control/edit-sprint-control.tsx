import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { ActionButton } from '@shared/components/action-button'
import type { EditSprintControlProps } from '../../types'
import { UpdateSprintForm } from '../update-sprint-form'

export function EditSprintControl({ projectKey, sprint }: EditSprintControlProps) {
  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <ActionButton
        icon={Pencil}
        label={t('sprints.actions.edit', { name: sprint.name })}
        onClick={() => setIsOpen(true)}
      />
      <Dialog
        title={t('sprints.update.title')}
        closeLabel={t('shell.close')}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      >
        <UpdateSprintForm
          projectKey={projectKey}
          sprint={sprint}
          onUpdated={() => setIsOpen(false)}
        />
      </Dialog>
    </>
  )
}
