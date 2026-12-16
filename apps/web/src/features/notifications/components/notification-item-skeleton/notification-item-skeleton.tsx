import { Skeleton } from '@atrium/ui'
import styles from './notification-item-skeleton.module.css'

export function NotificationItemSkeleton() {
  return (
    <div className={styles.item}>
      <Skeleton shape="circle" />
      <div className={styles.details}>
        <div className={styles.actor}>
          <Skeleton />
        </div>
        <Skeleton />
        <div className={styles.meta}>
          <Skeleton />
        </div>
      </div>
    </div>
  )
}
