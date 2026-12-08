import { Skeleton } from '@atrium/ui'
import styles from './invite-item-skeleton.module.css'

export function InviteItemSkeleton() {
  return (
    <div className={styles.item}>
      <div className={styles.badge}>
        <Skeleton shape="block" />
      </div>
      <div className={styles.details}>
        <div className={styles.expires}>
          <Skeleton />
        </div>
        <div className={styles.uses}>
          <Skeleton />
        </div>
        <div className={styles.author}>
          <Skeleton />
        </div>
      </div>
    </div>
  )
}
