import { Badge } from '@atrium/ui'
import {
  TaskListDueDate,
  TaskListPriority,
  TaskListStatus,
} from '@features/task-list'
import { TaskLink, formatEstimate, useEstimateUnits } from '@features/tasks'
import type { MyTaskRowProps } from '../../types'
import styles from './my-task-row.module.css'

export function MyTaskRow({ item }: MyTaskRowProps) {
  const { myTask, isOverdue } = item
  const { task, project, status } = myTask
  const { key, number, title, priority, dueDate, estimateMinutes } = task

  const units = useEstimateUnits()

  return (
    <li className={styles.row}>
      <div className={styles.heading}>
        <span className={styles.identity}>
          <Badge>{key}</Badge>
          <span className={styles.project}>{project.name}</span>
        </span>
        <TaskLink projectKey={project.key} number={number} className={styles.link}>
          {title}
        </TaskLink>
      </div>
      <div className={styles.meta}>
        <TaskListStatus status={status} />
        <TaskListDueDate dueDate={dueDate} isOverdue={isOverdue} />
        <TaskListPriority priority={priority} />
        {estimateMinutes !== null && (
          <span>{formatEstimate(estimateMinutes, units)}</span>
        )}
      </div>
    </li>
  )
}
