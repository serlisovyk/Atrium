import { z } from 'zod'
import { userSchema } from '@/users/schemas'
import {
  NOTIFICATION_CURSOR_SEPARATOR,
  NOTIFICATION_TYPE,
  NOTIFICATION_UNREAD_FILTER,
} from '../constants'

export const notificationTypeSchema = z.enum(NOTIFICATION_TYPE)

export const notificationCursorSchema = z.templateLiteral([
  z.iso.datetime(),
  NOTIFICATION_CURSOR_SEPARATOR,
  z.uuid(),
])

export const notificationsQuerySchema = z.object({
  cursor: notificationCursorSchema.optional(),
  unread: z.literal(NOTIFICATION_UNREAD_FILTER).optional(),
})

export const notificationParamsSchema = z.object({ id: z.uuid() })

export const notificationSchema = z.object({
  id: z.uuid(),
  type: notificationTypeSchema,
  createdAt: z.iso.datetime(),
  readAt: z.iso.datetime().nullable(),
  actor: z
    .object({
      id: z.uuid(),
      name: z.string(),
      avatarUrl: userSchema.shape.avatarUrl,
    })
    .nullable(),
  workspace: z
    .object({ id: z.uuid(), slug: z.string(), name: z.string() })
    .nullable(),
  project: z.object({ id: z.uuid(), key: z.string(), name: z.string() }).nullable(),
  task: z
    .object({
      id: z.uuid(),
      number: z.number().int(),
      title: z.string(),
      projectKey: z.string(),
    })
    .nullable(),
  data: z.record(z.string(), z.unknown()),
})

export const notificationsResponseSchema = z.object({
  items: z.array(notificationSchema),
  nextCursor: notificationCursorSchema.nullable(),
})

export const unreadCountResponseSchema = z.object({
  count: z.number().int().min(0),
})
