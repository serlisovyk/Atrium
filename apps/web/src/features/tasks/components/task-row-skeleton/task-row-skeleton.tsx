import { Skeleton } from '@atrium/ui'
import styles from './task-row-skeleton.module.css'

export function TaskRowSkeleton() {
  return (
    <div className={styles.row}>
      <div className={styles.key}>
        <Skeleton />
      </div>
      <div className={styles.title}>
        <Skeleton />
      </div>
      <Skeleton shape="circle" />
    </div>
  )
}
