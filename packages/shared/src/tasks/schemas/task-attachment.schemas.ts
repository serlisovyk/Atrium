import { z } from 'zod'
import { userSchema } from '@/users/schemas'
import { taskParamsSchema } from './task.schemas'

export const taskAttachmentSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  mime: z.string(),
  size: z.number().int().min(0),
  createdBy: z
    .object({
      id: z.uuid(),
      name: z.string(),
      avatarUrl: userSchema.shape.avatarUrl,
    })
    .nullable(),
  createdAt: z.iso.datetime(),
  url: z.url(),
  previewUrl: z.url().nullable(),
  expiresAt: z.iso.datetime(),
})

export const taskAttachmentParamsSchema = taskParamsSchema.extend({
  attachmentId: z.uuid(),
})

export const createTaskAttachmentRequestSchema = z.object({ fileId: z.uuid() })

export const taskAttachmentResponseSchema = z.object({
  attachment: taskAttachmentSchema,
})

export const taskAttachmentsResponseSchema = z.object({
  attachments: z.array(taskAttachmentSchema),
})
