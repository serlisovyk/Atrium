import { Skeleton } from '@atrium/ui'
import styles from './admin-user-item-skeleton.module.css'

export function AdminUserItemSkeleton() {
  return (
    <div className={styles.item}>
      <Skeleton shape="circle" />
      <div className={styles.details}>
        <div className={styles.name}>
          <Skeleton />
        </div>
        <div className={styles.email}>
          <Skeleton />
        </div>
        <div className={styles.registered}>
          <Skeleton />
        </div>
      </div>
    </div>
  )
}
