import { StatusSwatch } from '@features/statuses'
import type { TaskListStatusProps } from '../../types'
import styles from './task-list-status.module.css'

export function TaskListStatus({ status }: TaskListStatusProps) {
  if (!status) return null

  return (
    <span className={styles.status}>
      <StatusSwatch color={status.color} />
      {status.name}
    </span>
  )
}
