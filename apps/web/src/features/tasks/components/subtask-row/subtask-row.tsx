import { Badge } from '@atrium/ui'
import type { SubtaskRowProps } from '../../types'
import { TaskLink } from '../task-link'
import styles from './subtask-row.module.css'

export function SubtaskRow({ subtask, projectKey, statusName }: SubtaskRowProps) {
  return (
    <li className={styles.row}>
      <Badge>{subtask.key}</Badge>
      <TaskLink
        projectKey={projectKey}
        number={subtask.number}
        isReplace
        className={styles.title}
      >
        {subtask.title}
      </TaskLink>
      <span className={styles.status}>{statusName}</span>
    </li>
  )
}
