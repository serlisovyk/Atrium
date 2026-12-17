import { Skeleton } from '@atrium/ui'
import styles from './saved-item-skeleton.module.css'

export function SavedItemSkeleton() {
  return (
    <div className={styles.item}>
      <div className={styles.name}>
        <Skeleton />
      </div>
      <div className={styles.context}>
        <Skeleton />
      </div>
    </div>
  )
}
