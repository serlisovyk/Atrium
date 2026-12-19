import { createZodDto } from 'nestjs-zod'
import {
  notificationParamsSchema,
  notificationsQuerySchema,
  notificationsResponseSchema,
  unreadCountResponseSchema,
} from '@atrium/shared'

export class NotificationsQueryDto extends createZodDto(notificationsQuerySchema) {}

export class NotificationParamsDto extends createZodDto(notificationParamsSchema) {}

export class NotificationsResponseDto extends createZodDto(
  notificationsResponseSchema,
) {}

export class UnreadCountResponseDto extends createZodDto(
  unreadCountResponseSchema,
) {}
