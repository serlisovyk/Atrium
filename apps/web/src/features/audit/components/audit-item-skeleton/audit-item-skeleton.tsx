import { Skeleton } from '@atrium/ui'
import styles from './audit-item-skeleton.module.css'

export function AuditItemSkeleton() {
  return (
    <div className={styles.item}>
      <Skeleton shape="circle" />
      <Skeleton shape="circle" />
      <div className={styles.details}>
        <div className={styles.actor}>
          <Skeleton />
        </div>
        <div className={styles.text}>
          <Skeleton />
        </div>
        <div className={styles.meta}>
          <Skeleton />
        </div>
      </div>
    </div>
  )
}
