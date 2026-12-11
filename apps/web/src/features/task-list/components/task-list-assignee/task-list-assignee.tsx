import { Avatar } from '@atrium/ui'
import type { TaskListAssigneeProps } from '../../types'
import styles from './task-list-assignee.module.css'

export function TaskListAssignee({ assignee }: TaskListAssigneeProps) {
  if (!assignee) return null

  const { userId, name } = assignee

  return (
    <span className={styles.assignee}>
      <Avatar id={userId} name={name} />
      {name}
    </span>
  )
}
