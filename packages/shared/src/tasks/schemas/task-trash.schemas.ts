import { z } from 'zod'
import { taskFeedUserSchema } from './task-feed.schemas'

export const trashedTaskSchema = z.object({
  id: z.uuid(),
  number: z.number().int().min(1),
  key: z.string(),
  title: z.string(),
  deletedAt: z.iso.datetime(),
  purgeAt: z.iso.datetime(),
  deletedBy: taskFeedUserSchema.nullable(),
  subtaskCount: z.number().int().min(0),
  parentKey: z.string().nullable(),
  creatorId: z.uuid(),
})

export const trashResponseSchema = z.object({
  tasks: z.array(trashedTaskSchema),
})
