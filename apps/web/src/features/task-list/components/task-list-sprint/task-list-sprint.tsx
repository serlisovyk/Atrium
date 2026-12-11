import { Timer } from 'lucide-react'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import type { TaskListSprintProps } from '../../types'
import styles from './task-list-sprint.module.css'

export function TaskListSprint({ sprint }: TaskListSprintProps) {
  if (!sprint) return null

  return (
    <span className={styles.sprint}>
      <Timer
        className={styles.icon}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
      {sprint.name}
    </span>
  )
}
