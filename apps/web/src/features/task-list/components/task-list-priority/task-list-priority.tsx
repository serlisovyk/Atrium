import { Flag } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { TASK_PRIORITY } from '@atrium/shared'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import type { TaskListPriorityProps } from '../../types'
import styles from './task-list-priority.module.css'

export function TaskListPriority({ priority }: TaskListPriorityProps) {
  const { t } = useTranslation()

  if (priority === TASK_PRIORITY.NONE) return null

  return (
    <span className={styles.priority} data-priority={priority}>
      <Flag
        className={styles.icon}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
      {t(`tasks.options.priority.${priority}`)}
    </span>
  )
}
