import type { z } from 'zod'
import type {
  taskFeedCursorSchema,
  taskFeedItemSchema,
  taskFeedQuerySchema,
  taskFeedResponseSchema,
  taskFeedUserSchema,
} from '@/tasks/schemas'

export type TaskFeedCursor = z.infer<typeof taskFeedCursorSchema>

export type TaskFeedUser = z.infer<typeof taskFeedUserSchema>

export type TaskFeedItem = z.infer<typeof taskFeedItemSchema>

export type TaskFeedQuery = z.infer<typeof taskFeedQuerySchema>

export type TaskFeedResponse = z.infer<typeof taskFeedResponseSchema>
