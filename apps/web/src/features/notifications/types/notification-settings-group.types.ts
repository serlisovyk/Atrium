import type { NotificationType } from '@atrium/shared'

export type NotificationSettingsGroupId = 'tasks' | 'mentions' | 'access' | 'admin'

export interface NotificationSettingsGroupDefinition {
  id: NotificationSettingsGroupId
  types: readonly NotificationType[]
  isAdminOnly: boolean
}
