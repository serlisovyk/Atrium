import { useId } from 'react'
import { Badge } from '@atrium/ui'
import type { TaskGroupProps } from '../../types'
import { TaskRow } from '../task-row'
import styles from './task-group.module.css'

export function TaskGroup({ group, projectKey }: TaskGroupProps) {
  const { status, items } = group

  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className={styles.group}>
      <div className={styles.header}>
        <h2 id={headingId} className={styles.title}>
          {status.name}
        </h2>
        <Badge>{items.length}</Badge>
      </div>
      <ul className={styles.list}>
        {items.map((item) => (
          <TaskRow key={item.task.id} item={item} projectKey={projectKey} />
        ))}
      </ul>
    </section>
  )
}
