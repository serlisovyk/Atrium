import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '@atrium/ui'
import { ActionButton } from '@shared/components/action-button'
import type { PurgeTaskControlProps } from '../../types'

export function PurgeTaskControl({ task, onConfirm }: PurgeTaskControlProps) {
  const { key, subtaskCount } = task

  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  const description =
    subtaskCount > 0
      ? t('trash.purge.withSubtasks', { key, count: subtaskCount })
      : t('trash.purge.description', { key })

  return (
    <>
      <ActionButton
        icon={Trash2}
        label={t('trash.purge.named', { key })}
        onClick={() => setIsOpen(true)}
      />
      <ConfirmDialog
        title={t('trash.purge.title')}
        description={description}
        confirmLabel={t('trash.purge.confirm')}
        cancelLabel={t('common.cancel')}
        closeLabel={t('shell.close')}
        isOpen={isOpen}
        onConfirm={onConfirm}
        onClose={() => setIsOpen(false)}
      />
    </>
  )
}
