import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, ConfirmDialog } from '@atrium/ui'
import { useDeleteTask } from '../../hooks'
import type { DeleteTaskButtonProps } from '../../types'
import styles from './delete-task-button.module.css'

export function DeleteTaskButton(props: DeleteTaskButtonProps) {
  const { task, subtaskCount } = props

  const { t } = useTranslation()

  const { isFailed, remove } = useDeleteTask(props)

  const [isOpen, setIsOpen] = useState(false)

  const description =
    subtaskCount > 0
      ? t('tasks.delete.withSubtasks', { key: task.key, count: subtaskCount })
      : t('tasks.delete.description', { key: task.key })

  return (
    <div className={styles.delete}>
      {isFailed && (
        <p role="alert" className={styles.error}>
          {t('tasks.delete.error')}
        </p>
      )}
      <Button variant="secondary" onClick={() => setIsOpen(true)}>
        {t('tasks.delete.label')}
      </Button>
      <ConfirmDialog
        title={t('tasks.delete.title')}
        description={description}
        confirmLabel={t('tasks.delete.confirm')}
        cancelLabel={t('common.cancel')}
        closeLabel={t('shell.close')}
        isOpen={isOpen}
        onConfirm={remove}
        onClose={() => setIsOpen(false)}
      />
    </div>
  )
}
