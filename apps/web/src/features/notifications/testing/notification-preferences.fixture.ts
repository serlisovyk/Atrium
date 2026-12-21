import {
  NOTIFICATION_TYPE,
  type NotificationPreference,
  type NotificationType,
} from '@atrium/shared'

export function buildNotificationPreferences(
  disabled: readonly NotificationType[] = [],
): NotificationPreference[] {
  return Object.values(NOTIFICATION_TYPE).map((type) => ({
    type,
    enabled: !disabled.includes(type),
  }))
}
