import {
  notificationPreferencesResponseSchema,
  notificationsResponseSchema,
  unreadCountResponseSchema,
  type NotificationCursor,
  type UpdateNotificationPreferencesRequest,
} from '@atrium/shared'
import { BaseService, emptyResponseSchema } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class NotificationsService extends BaseService {
  list(cursor: NotificationCursor | undefined) {
    return this.get(API_ROUTES.NOTIFICATIONS, notificationsResponseSchema, {
      params: { cursor },
    })
  }

  unreadCount() {
    return this.get(API_ROUTES.NOTIFICATIONS_UNREAD_COUNT, unreadCountResponseSchema)
  }

  markRead(notificationId: string) {
    return this.post(
      API_ROUTES.notificationRead(notificationId),
      emptyResponseSchema,
    )
  }

  markAllRead() {
    return this.post(API_ROUTES.NOTIFICATIONS_READ_ALL, emptyResponseSchema)
  }

  preferences() {
    return this.get(
      API_ROUTES.NOTIFICATION_PREFERENCES,
      notificationPreferencesResponseSchema,
    )
  }

  savePreferences(request: UpdateNotificationPreferencesRequest) {
    return this.put(
      API_ROUTES.NOTIFICATION_PREFERENCES,
      notificationPreferencesResponseSchema,
      request,
    )
  }
}

export const notificationsService = new NotificationsService()
