import { useTranslation } from 'react-i18next'
import { Badge } from '@atrium/ui'
import { BoardCardLabels } from '@features/board'
import {
  TaskBlockedMark,
  TaskLink,
  formatEstimate,
  useEstimateUnits,
} from '@features/tasks'
import type { TaskTableRowProps } from '../../types'
import { TaskListAssignee } from '../task-list-assignee'
import { TaskListDueDate } from '../task-list-due-date'
import { TaskListPriority } from '../task-list-priority'
import { TaskListStatus } from '../task-list-status'
import styles from './task-table-row.module.css'

export function TaskTableRow(props: TaskTableRowProps) {
  const { row, projectKey, hasSprints } = props
  const { task, status, assignee, labels, sprint, isOverdue } = row
  const {
    key,
    number,
    title,
    priority,
    dueDate,
    estimateMinutes,
    points,
    parentKey,
    isBlocked,
  } = task

  const { t } = useTranslation()

  const units = useEstimateUnits()

  return (
    <tr className={styles.row}>
      <td className={styles.cell}>
        <Badge>{key}</Badge>
      </td>
      <td className={styles.cell}>
        <TaskLink projectKey={projectKey} number={number} className={styles.link}>
          {title}
        </TaskLink>
        {parentKey && (
          <span className={styles.parent}>
            {t('taskList.subtaskOf', { key: parentKey })}
          </span>
        )}
        {isBlocked && <TaskBlockedMark />}
      </td>
      <td className={styles.cell}>
        <TaskListStatus status={status} />
      </td>
      <td className={styles.cell}>
        <TaskListAssignee assignee={assignee} />
      </td>
      <td className={styles.cell}>
        <TaskListPriority priority={priority} />
      </td>
      <td className={styles.cell}>
        <TaskListDueDate dueDate={dueDate} isOverdue={isOverdue} />
      </td>
      <td className={styles.cell}>
        {estimateMinutes !== null && formatEstimate(estimateMinutes, units)}
      </td>
      <td className={styles.cell}>{points !== null && points}</td>
      {hasSprints && <td className={styles.cell}>{sprint?.name}</td>}
      <td className={styles.cell}>
        {labels.length > 0 && <BoardCardLabels labels={labels} />}
      </td>
    </tr>
  )
}
