import type { NotificationPreference, NotificationType } from '@atrium/shared'
import type { NotificationSettingsGroupDefinition } from './notification-settings-group.types'

export interface NotificationSettingsGroupProps {
  group: NotificationSettingsGroupDefinition
  preferences: readonly NotificationPreference[]
  onChange: (type: NotificationType, enabled: boolean) => void
}
