import { useTranslation } from 'react-i18next'
import { VisuallyHidden } from '@atrium/ui'
import { formatCalendarDate } from '@shared/utils/format-calendar-date'
import type { TaskListDueDateProps } from '../../types'
import styles from './task-list-due-date.module.css'

export function TaskListDueDate({ dueDate, isOverdue }: TaskListDueDateProps) {
  const { t, i18n } = useTranslation()

  if (dueDate === null) return null

  return (
    <span className={styles.dueDate} data-overdue={isOverdue}>
      {formatCalendarDate(dueDate, i18n.language)}
      {isOverdue && <VisuallyHidden>{t('taskList.overdue')}</VisuallyHidden>}
    </span>
  )
}
