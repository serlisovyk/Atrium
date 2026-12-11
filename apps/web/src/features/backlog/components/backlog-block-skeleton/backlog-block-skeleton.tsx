import { Skeleton } from '@atrium/ui'
import styles from './backlog-block-skeleton.module.css'

export function BacklogBlockSkeleton() {
  return (
    <div className={styles.block}>
      <Skeleton />
      <Skeleton />
      <Skeleton />
    </div>
  )
}
