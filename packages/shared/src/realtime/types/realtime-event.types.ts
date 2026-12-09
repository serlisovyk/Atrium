import type { z } from 'zod'
import type {
  accessRevokedEventSchema,
  projectDeletedEventSchema,
  projectEventSchema,
  projectResyncEventSchema,
  statusDeletedEventSchema,
  statusEventSchema,
  statusMovedEventSchema,
  taskDeletedEventSchema,
  taskChangedEventSchema,
  taskCommentDeletedEventSchema,
  taskCommentEventSchema,
  taskMovedEventSchema,
} from '@/realtime/schemas'

export type ProjectEvent = z.infer<typeof projectEventSchema>

export type ProjectDeletedEvent = z.infer<typeof projectDeletedEventSchema>

export type ProjectResyncEvent = z.infer<typeof projectResyncEventSchema>

export type StatusEvent = z.infer<typeof statusEventSchema>

export type StatusMovedEvent = z.infer<typeof statusMovedEventSchema>

export type StatusDeletedEvent = z.infer<typeof statusDeletedEventSchema>

export type TaskChangedEvent = z.infer<typeof taskChangedEventSchema>

export type TaskMovedEvent = z.infer<typeof taskMovedEventSchema>

export type TaskDeletedEvent = z.infer<typeof taskDeletedEventSchema>

export type TaskCommentEvent = z.infer<typeof taskCommentEventSchema>

export type TaskCommentDeletedEvent = z.infer<typeof taskCommentDeletedEventSchema>

export type AccessRevokedEvent = z.infer<typeof accessRevokedEventSchema>
