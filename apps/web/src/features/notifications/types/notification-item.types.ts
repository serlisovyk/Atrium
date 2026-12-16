import type { Notification } from '@atrium/shared'

export interface NotificationItemProps {
  notification: Notification
  onOpen: (notification: Notification) => void
}
