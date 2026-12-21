import { Skeleton } from '@atrium/ui'
import styles from './access-token-row-skeleton.module.css'

export function AccessTokenRowSkeleton() {
  return (
    <div className={styles.row}>
      <div className={styles.name}>
        <Skeleton />
      </div>
      <div className={styles.meta}>
        <Skeleton />
      </div>
    </div>
  )
}
