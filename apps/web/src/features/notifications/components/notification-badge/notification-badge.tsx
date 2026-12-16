import { formatUnreadCount } from '../../utils'
import type { NotificationBadgeProps } from '../../types'
import styles from './notification-badge.module.css'

export function NotificationBadge({ count }: NotificationBadgeProps) {
  if (count === 0) return

  return (
    <span className={styles.badge} aria-hidden="true">
      {formatUnreadCount(count)}
    </span>
  )
}
