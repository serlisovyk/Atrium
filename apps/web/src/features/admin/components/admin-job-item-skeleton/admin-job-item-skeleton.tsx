import { Skeleton } from '@atrium/ui'
import styles from './admin-job-item-skeleton.module.css'

export function AdminJobItemSkeleton() {
  return (
    <div className={styles.item}>
      <div className={styles.name}>
        <Skeleton />
      </div>
      <div className={styles.details}>
        <Skeleton />
      </div>
    </div>
  )
}
