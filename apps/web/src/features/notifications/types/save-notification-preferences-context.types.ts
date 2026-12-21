import type { NotificationPreferencesResponse } from '@atrium/shared'

export interface SaveNotificationPreferencesContext {
  previousPreferences: NotificationPreferencesResponse | undefined
}
