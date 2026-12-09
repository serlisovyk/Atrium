import type { z } from 'zod'
import type {
  taskCommentRequestSchema,
  taskCommentResponseSchema,
  taskCommentSchema,
  taskCommentsQuerySchema,
  taskCommentsResponseSchema,
} from '@/tasks/schemas'

export type TaskComment = z.infer<typeof taskCommentSchema>

export type TaskCommentRequest = z.infer<typeof taskCommentRequestSchema>

export type TaskCommentsQuery = z.infer<typeof taskCommentsQuerySchema>

export type TaskCommentResponse = z.infer<typeof taskCommentResponseSchema>

export type TaskCommentsResponse = z.infer<typeof taskCommentsResponseSchema>
