import { useMarkNotificationReadMutation } from '../../queries'
import type { NotificationListProps } from '../../types'
import { NotificationItem } from '../notification-item'
import styles from './notification-list.module.css'

export function NotificationList({ notifications }: NotificationListProps) {
  const { markRead } = useMarkNotificationReadMutation()

  return (
    <ul className={styles.list}>
      {notifications.map((notification) => (
        <NotificationItem
          key={notification.id}
          notification={notification}
          onOpen={({ id, readAt }) => {
            if (readAt === null) markRead(id)
          }}
        />
      ))}
    </ul>
  )
}
