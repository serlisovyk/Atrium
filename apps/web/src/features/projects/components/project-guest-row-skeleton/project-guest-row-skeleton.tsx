import { Skeleton } from '@atrium/ui'
import styles from './project-guest-row-skeleton.module.css'

export function ProjectGuestRowSkeleton() {
  return (
    <div className={styles.row}>
      <Skeleton shape="circle" />
      <div className={styles.identity}>
        <div className={styles.name}>
          <Skeleton />
        </div>
        <div className={styles.email}>
          <Skeleton />
        </div>
      </div>
    </div>
  )
}
