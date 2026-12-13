import type { z } from 'zod'
import type {
  createTaskLinkRequestSchema,
  taskDetailResponseSchema,
  taskLinkGroupSchema,
  taskLinkSchema,
  taskLinkTypeSchema,
  taskLinksResponseSchema,
  taskLinksSchema,
} from '@/tasks/schemas'

export type TaskLinkType = z.infer<typeof taskLinkTypeSchema>

export type TaskLinkGroup = z.infer<typeof taskLinkGroupSchema>

export type TaskLink = z.infer<typeof taskLinkSchema>

export type TaskLinks = z.infer<typeof taskLinksSchema>

export type CreateTaskLinkRequest = z.infer<typeof createTaskLinkRequestSchema>

export type TaskLinksResponse = z.infer<typeof taskLinksResponseSchema>

export type TaskDetailResponse = z.infer<typeof taskDetailResponseSchema>
