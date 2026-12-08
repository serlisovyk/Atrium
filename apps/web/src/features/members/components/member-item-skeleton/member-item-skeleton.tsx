import { Skeleton } from '@atrium/ui'
import styles from './member-item-skeleton.module.css'

export function MemberItemSkeleton() {
  return (
    <div className={styles.item}>
      <Skeleton shape="circle" />
      <div className={styles.identity}>
        <div className={styles.name}>
          <Skeleton />
        </div>
        <div className={styles.email}>
          <Skeleton />
        </div>
      </div>
      <div className={styles.badge}>
        <Skeleton shape="block" />
      </div>
    </div>
  )
}
