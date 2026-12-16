import type { z } from 'zod'
import type {
  notificationCursorSchema,
  notificationParamsSchema,
  notificationSchema,
  notificationsQuerySchema,
  notificationsResponseSchema,
  notificationTypeSchema,
  unreadCountResponseSchema,
} from '@/notifications/schemas'

export type NotificationType = z.infer<typeof notificationTypeSchema>

export type NotificationCursor = z.infer<typeof notificationCursorSchema>

export type NotificationsQuery = z.infer<typeof notificationsQuerySchema>

export type NotificationParams = z.infer<typeof notificationParamsSchema>

export type Notification = z.infer<typeof notificationSchema>

export type NotificationsResponse = z.infer<typeof notificationsResponseSchema>

export type UnreadCountResponse = z.infer<typeof unreadCountResponseSchema>
