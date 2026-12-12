import { Skeleton } from '@atrium/ui'
import styles from './task-template-row-skeleton.module.css'

export function TaskTemplateRowSkeleton() {
  return (
    <div className={styles.row}>
      <div className={styles.name}>
        <Skeleton />
      </div>
    </div>
  )
}
