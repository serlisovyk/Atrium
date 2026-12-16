import type { Notification } from '@atrium/shared'

export interface NotificationTextSource extends Omit<Notification, 'type'> {
  type: string
}
