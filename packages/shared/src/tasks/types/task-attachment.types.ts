import type { z } from 'zod'
import type {
  createTaskAttachmentRequestSchema,
  taskAttachmentResponseSchema,
  taskAttachmentSchema,
  taskAttachmentsResponseSchema,
} from '@/tasks/schemas'

export type TaskAttachment = z.infer<typeof taskAttachmentSchema>

export type CreateTaskAttachmentRequest = z.infer<
  typeof createTaskAttachmentRequestSchema
>

export type TaskAttachmentResponse = z.infer<typeof taskAttachmentResponseSchema>

export type TaskAttachmentsResponse = z.infer<typeof taskAttachmentsResponseSchema>
