import { Skeleton } from '@atrium/ui'
import styles from './trash-row-skeleton.module.css'

export function TrashRowSkeleton() {
  return (
    <div className={styles.row}>
      <div className={styles.title}>
        <Skeleton />
      </div>
      <div className={styles.meta}>
        <Skeleton />
      </div>
    </div>
  )
}
