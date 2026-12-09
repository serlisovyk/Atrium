import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { ActionButton } from '@shared/components/action-button'
import type { EditLabelControlProps } from '../../types'
import { UpdateLabelForm } from '../update-label-form'

export function EditLabelControl({ label }: EditLabelControlProps) {
  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <ActionButton
        icon={Pencil}
        label={t('labels.actions.edit', { name: label.name })}
        onClick={() => setIsOpen(true)}
      />
      <Dialog
        title={t('labels.update.title')}
        closeLabel={t('shell.close')}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      >
        <UpdateLabelForm label={label} onUpdated={() => setIsOpen(false)} />
      </Dialog>
    </>
  )
}
