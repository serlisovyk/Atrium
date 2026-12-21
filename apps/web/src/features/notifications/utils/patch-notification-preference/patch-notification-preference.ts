import type { NotificationPreference, NotificationType } from '@atrium/shared'

export function patchNotificationPreference(
  items: readonly NotificationPreference[],
  type: NotificationType,
  enabled: boolean,
): NotificationPreference[] {
  return items.map((item) => {
    if (item.type !== type) return item

    return { ...item, enabled }
  })
}
