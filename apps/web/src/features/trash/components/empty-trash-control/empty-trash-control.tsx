import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, ConfirmDialog } from '@atrium/ui'
import { useEmptyTrash } from '../../hooks'
import type { EmptyTrashControlProps } from '../../types'
import styles from './empty-trash-control.module.css'

export function EmptyTrashControl({ projectKey, count }: EmptyTrashControlProps) {
  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)

  const { empty, isError } = useEmptyTrash(projectKey)

  return (
    <div className={styles.control}>
      <Button variant="secondary" onClick={() => setIsOpen(true)}>
        {t('trash.clear.label')}
      </Button>
      {isError && (
        <p role="alert" className={styles.error}>
          {t('trash.clear.error')}
        </p>
      )}
      <ConfirmDialog
        title={t('trash.clear.title')}
        description={t('trash.clear.description', { count })}
        confirmLabel={t('trash.clear.confirm')}
        cancelLabel={t('common.cancel')}
        closeLabel={t('shell.close')}
        isOpen={isOpen}
        onConfirm={() => empty()}
        onClose={() => setIsOpen(false)}
      />
    </div>
  )
}
