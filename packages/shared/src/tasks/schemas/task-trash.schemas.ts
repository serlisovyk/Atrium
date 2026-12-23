import { z } from 'zod'
import { pageMetaSchema } from '@/pagination/schemas'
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
  creatorId: z.uuid().nullable(),
})

export const trashResponseSchema = pageMetaSchema.extend({
  tasks: z.array(trashedTaskSchema),
})
