import { useEffect, useRef } from 'react'
import { Badge } from '@atrium/ui'
import { StatusSwatch } from '@features/statuses'
import { TaskLink } from '@features/tasks'
import type { BacklogTaskRowProps } from '../../types'
import { BacklogMoveMenu } from '../backlog-move-menu'
import styles from './backlog-task-row.module.css'

export function BacklogTaskRow(props: BacklogTaskRowProps) {
  const { task, status, groups, projectKey, canMove, isMoved, onMove } = props

  const { key, number, title, points } = task

  const rowRef = useRef<HTMLLIElement>(null)

  useEffect(() => {
    if (!isMoved) return

    rowRef.current?.querySelector<HTMLElement>('[aria-haspopup="menu"]')?.focus()
  }, [isMoved])

  return (
    <li ref={rowRef} className={styles.row}>
      <Badge>{key}</Badge>
      <TaskLink projectKey={projectKey} number={number} className={styles.link}>
        {title}
      </TaskLink>
      {status && (
        <span className={styles.status}>
          <StatusSwatch color={status.color} />
          {status.name}
        </span>
      )}
      {points !== null && <span className={styles.points}>{points}</span>}
      {canMove && <BacklogMoveMenu task={task} groups={groups} onMove={onMove} />}
    </li>
  )
}
