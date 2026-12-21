import { z } from 'zod'
import { notificationTypeSchema } from './notification.schemas'

export const notificationPreferenceSchema = z.object({
  type: notificationTypeSchema,
  enabled: z.boolean(),
})

export const notificationPreferencesResponseSchema = z.object({
  items: z.array(notificationPreferenceSchema),
})

export const updateNotificationPreferencesRequestSchema = z.object({
  items: z
    .array(notificationPreferenceSchema)
    .refine((items) => new Set(items.map(({ type }) => type)).size === items.length),
})
