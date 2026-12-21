import type { NotificationPreference, NotificationType } from '@atrium/shared'
import { NOTIFICATION_TYPES } from './notification-preferences.constants'

export function toPreferences(
  disabledTypes: readonly NotificationType[],
): NotificationPreference[] {
  return NOTIFICATION_TYPES.map((type) => ({
    type,
    enabled: !disabledTypes.includes(type),
  }))
}

export function toDisabledTypes(
  items: readonly NotificationPreference[],
): NotificationType[] {
  return items.filter(({ enabled }) => !enabled).map(({ type }) => type)
}
