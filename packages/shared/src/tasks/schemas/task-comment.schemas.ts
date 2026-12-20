import { z } from 'zod'
import { pageMetaSchema, pageQuerySchema } from '@/pagination/schemas'
import { TASK_COMMENT_MAX_LENGTH, TASK_COMMENT_MIN_LENGTH } from '../constants'
import { taskParamsSchema } from './task.schemas'

export const taskCommentSchema = z.object({
  id: z.uuid(),
  taskId: z.uuid(),
  authorId: z.uuid(),
  body: z.string(),
  createdAt: z.iso.datetime(),
  editedAt: z.iso.datetime().nullable(),
})

export const taskCommentParamsSchema = taskParamsSchema.extend({
  commentId: z.uuid(),
})

export const taskCommentRequestSchema = z.object({
  body: z.string().trim().min(TASK_COMMENT_MIN_LENGTH).max(TASK_COMMENT_MAX_LENGTH),
})

export const taskCommentsQuerySchema = pageQuerySchema

export const taskCommentResponseSchema = z.object({ comment: taskCommentSchema })

export const taskCommentsResponseSchema = pageMetaSchema.extend({
  comments: z.array(taskCommentSchema),
})
