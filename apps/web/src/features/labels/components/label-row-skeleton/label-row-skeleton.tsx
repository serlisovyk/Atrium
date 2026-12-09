import { Skeleton } from '@atrium/ui'
import styles from './label-row-skeleton.module.css'

export function LabelRowSkeleton() {
  return (
    <div className={styles.row}>
      <Skeleton shape="circle" />
      <div className={styles.name}>
        <Skeleton />
      </div>
    </div>
  )
}
