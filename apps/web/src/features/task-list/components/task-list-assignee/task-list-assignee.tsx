import { Avatar } from '@atrium/ui'
import type { TaskListAssigneeProps } from '../../types'
import styles from './task-list-assignee.module.css'

export function TaskListAssignee({ assignee }: TaskListAssigneeProps) {
  if (!assignee) return null

  const { userId, name, avatarUrl } = assignee

  return (
    <span className={styles.assignee}>
      <Avatar id={userId} name={name} src={avatarUrl} />
      {name}
    </span>
  )
}
