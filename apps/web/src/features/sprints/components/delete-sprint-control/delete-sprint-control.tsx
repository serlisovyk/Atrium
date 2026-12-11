import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '@atrium/ui'
import { ActionButton } from '@shared/components/action-button'
import { FormError } from '@shared/forms'
import { useDeleteSprint } from '../../hooks'
import type { DeleteSprintControlProps } from '../../types'

export function DeleteSprintControl({
  projectKey,
  sprint,
}: DeleteSprintControlProps) {
  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  const { remove, isError } = useDeleteSprint(projectKey)

  return (
    <>
      <ActionButton
        icon={Trash2}
        label={t('sprints.actions.remove', { name: sprint.name })}
        onClick={() => setIsOpen(true)}
      />
      {isError && <FormError kind="GENERAL" />}
      <ConfirmDialog
        title={t('sprints.delete.title')}
        description={t('sprints.delete.description', { name: sprint.name })}
        confirmLabel={t('sprints.delete.confirm')}
        cancelLabel={t('common.cancel')}
        closeLabel={t('shell.close')}
        isOpen={isOpen}
        onConfirm={() => remove(sprint.id)}
        onClose={() => setIsOpen(false)}
      />
    </>
  )
}
