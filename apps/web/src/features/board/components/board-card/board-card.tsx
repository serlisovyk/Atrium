import { Badge } from '@atrium/ui'
import { TaskLink } from '@features/tasks'
import type { BoardCardProps } from '../../types'
import styles from './board-card.module.css'

export function BoardCard({ card, projectKey }: BoardCardProps) {
  const { key, number, title } = card.task

  return (
    <li className={styles.card}>
      <Badge>{key}</Badge>
      <p className={styles.title}>
        <TaskLink projectKey={projectKey} number={number} className={styles.link}>
          {title}
        </TaskLink>
      </p>
    </li>
  )
}
