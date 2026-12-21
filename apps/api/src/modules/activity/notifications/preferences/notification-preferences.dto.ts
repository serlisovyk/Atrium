import { createZodDto } from 'nestjs-zod'
import {
  notificationPreferencesResponseSchema,
  updateNotificationPreferencesRequestSchema,
} from '@atrium/shared'

export class UpdateNotificationPreferencesRequestDto extends createZodDto(
  updateNotificationPreferencesRequestSchema,
) {}

export class NotificationPreferencesResponseDto extends createZodDto(
  notificationPreferencesResponseSchema,
) {}
