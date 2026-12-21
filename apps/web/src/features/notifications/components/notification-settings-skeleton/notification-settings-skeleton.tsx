import { Skeleton } from '@atrium/ui'
import styles from './notification-settings-skeleton.module.css'

export function NotificationSettingsSkeleton() {
  return (
    <div className={styles.row}>
      <div className={styles.name}>
        <Skeleton />
      </div>
      <div className={styles.hint}>
        <Skeleton />
      </div>
    </div>
  )
}
