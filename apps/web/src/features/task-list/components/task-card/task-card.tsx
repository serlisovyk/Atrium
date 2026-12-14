import { useTranslation } from 'react-i18next'
import { Badge } from '@atrium/ui'
import { TaskBlockedMark, TaskLink } from '@features/tasks'
import type { TaskCardProps } from '../../types'
import { TaskListAssignee } from '../task-list-assignee'
import { TaskListDueDate } from '../task-list-due-date'
import { TaskListPoints } from '../task-list-points'
import { TaskListSprint } from '../task-list-sprint'
import { TaskListPriority } from '../task-list-priority'
import { TaskListStatus } from '../task-list-status'
import styles from './task-card.module.css'

export function TaskCard({ row, projectKey }: TaskCardProps) {
  const { task, status, assignee, sprint, isOverdue } = row
  const { key, number, title, priority, dueDate, points, parentKey, isBlocked } =
    task

  const { t } = useTranslation()

  return (
    <li className={styles.card}>
      <div className={styles.heading}>
        <Badge>{key}</Badge>
        <TaskLink projectKey={projectKey} number={number} className={styles.link}>
          {title}
        </TaskLink>
      </div>
      {parentKey && (
        <span className={styles.parent}>
          {t('taskList.subtaskOf', { key: parentKey })}
        </span>
      )}
      <div className={styles.meta}>
        {isBlocked && <TaskBlockedMark />}
        <TaskListStatus status={status} />
        <TaskListAssignee assignee={assignee} />
        <TaskListPriority priority={priority} />
        <TaskListDueDate dueDate={dueDate} isOverdue={isOverdue} />
        <TaskListPoints points={points} />
        <TaskListSprint sprint={sprint} />
      </div>
    </li>
  )
}
