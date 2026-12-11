import { useTranslation } from 'react-i18next'
import { VisuallyHidden } from '@atrium/ui'
import { formatDueDate } from '@features/tasks'
import type { TaskListDueDateProps } from '../../types'
import styles from './task-list-due-date.module.css'

export function TaskListDueDate({ dueDate, isOverdue }: TaskListDueDateProps) {
  const { t, i18n } = useTranslation()

  if (dueDate === null) return null

  return (
    <span className={styles.dueDate} data-overdue={isOverdue}>
      {formatDueDate(dueDate, i18n.language)}
      {isOverdue && <VisuallyHidden>{t('taskList.overdue')}</VisuallyHidden>}
    </span>
  )
}
