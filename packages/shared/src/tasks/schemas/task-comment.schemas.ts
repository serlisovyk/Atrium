import { z } from 'zod'
import {
  TASK_COMMENT_MAX_LENGTH,
  TASK_COMMENT_MIN_LENGTH,
  TASK_COMMENTS_PAGE_MAX,
  TASK_COMMENTS_PAGE_SIZE_DEFAULT,
  TASK_COMMENTS_PAGE_SIZE_MAX,
} from '../constants'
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

export const taskCommentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(TASK_COMMENTS_PAGE_MAX).default(1),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(TASK_COMMENTS_PAGE_SIZE_MAX)
    .default(TASK_COMMENTS_PAGE_SIZE_DEFAULT),
})

export const taskCommentResponseSchema = z.object({ comment: taskCommentSchema })

export const taskCommentsResponseSchema = z.object({
  comments: z.array(taskCommentSchema),
  total: z.number().int().min(0),
  page: z.number().int(),
  pageSize: z.number().int(),
})
