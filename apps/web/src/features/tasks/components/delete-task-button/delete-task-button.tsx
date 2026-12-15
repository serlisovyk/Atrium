import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { useDeleteTask } from '../../hooks'
import type { DeleteTaskButtonProps } from '../../types'
import styles from './delete-task-button.module.css'

export function DeleteTaskButton(props: DeleteTaskButtonProps) {
  const { t } = useTranslation()

  const { isFailed, remove } = useDeleteTask(props)

  return (
    <div className={styles.delete}>
      {isFailed && (
        <p role="alert" className={styles.error}>
          {t('tasks.delete.error')}
        </p>
      )}
      <Button variant="secondary" onClick={remove}>
        {t('tasks.delete.label')}
      </Button>
    </div>
  )
}
