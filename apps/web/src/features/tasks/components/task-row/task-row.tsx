import { CalendarDays, Clock, Flag } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { TASK_PRIORITY } from '@atrium/shared'
import { Avatar, Badge, ICON_STROKE_WIDTH } from '@atrium/ui'
import { useFormatEstimate } from '../../hooks'
import type { TaskRowProps } from '../../types'
import { formatDueDate } from '../../utils'
import { TaskLink } from '../task-link'
import styles from './task-row.module.css'

export function TaskRow({ item, projectKey }: TaskRowProps) {
  const { task, assignee } = item
  const { key, number, title, priority, dueDate, estimateMinutes } = task

  const { t, i18n } = useTranslation()

  const formatEstimate = useFormatEstimate()

  const hasPriority = priority !== TASK_PRIORITY.NONE

  return (
    <li className={styles.row}>
      <span className={styles.key}>
        <Badge>{key}</Badge>
      </span>
      <p className={styles.title}>
        <TaskLink projectKey={projectKey} number={number} className={styles.link}>
          {title}
        </TaskLink>
      </p>
      <div className={styles.meta}>
        {hasPriority && (
          <span className={styles.metaItem} data-priority={priority}>
            <Flag
              className={styles.icon}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
            {t(`tasks.options.priority.${priority}`)}
          </span>
        )}
        {dueDate && (
          <span className={styles.metaItem}>
            <CalendarDays
              className={styles.icon}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
            {formatDueDate(dueDate, i18n.language)}
          </span>
        )}
        {estimateMinutes !== null && (
          <span className={styles.metaItem}>
            <Clock
              className={styles.icon}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
            {formatEstimate(estimateMinutes)}
          </span>
        )}
      </div>
      {assignee && <Avatar id={assignee.userId} name={assignee.name} />}
    </li>
  )
}
