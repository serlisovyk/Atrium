import { Skeleton } from '@atrium/ui'
import styles from './status-row-skeleton.module.css'

export function StatusRowSkeleton() {
  return (
    <div className={styles.row}>
      <Skeleton shape="circle" />
      <div className={styles.identity}>
        <div className={styles.name}>
          <Skeleton />
        </div>
        <div className={styles.category}>
          <Skeleton />
        </div>
      </div>
    </div>
  )
}
