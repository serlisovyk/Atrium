import { z } from 'zod'
import { statusCategorySchema } from '@/statuses/schemas'
import {
  TASK_KEY_PATTERN,
  TASK_KEY_SEPARATOR,
  TASK_LINK_GROUP,
  TASK_LINK_TYPE,
  TASK_NUMBER_MAX,
} from '../constants'
import { taskParamsSchema, taskWithWatchSchema } from './task.schemas'

export const taskLinkTypeSchema = z.enum(TASK_LINK_TYPE)

export const taskLinkGroupSchema = z.enum(TASK_LINK_GROUP)

export const taskKeySchema = z
  .string()
  .regex(TASK_KEY_PATTERN)
  .refine((key) => Number(key.split(TASK_KEY_SEPARATOR)[1]) <= TASK_NUMBER_MAX)

export const taskLinkSchema = z.object({
  id: z.uuid(),
  key: z.string(),
  title: z.string(),
  statusCategory: statusCategorySchema,
})

export const taskLinksSchema = z.object({
  [TASK_LINK_GROUP.BLOCKS]: z.array(taskLinkSchema),
  [TASK_LINK_GROUP.BLOCKED_BY]: z.array(taskLinkSchema),
  [TASK_LINK_GROUP.RELATES]: z.array(taskLinkSchema),
  [TASK_LINK_GROUP.DUPLICATES]: z.array(taskLinkSchema),
  [TASK_LINK_GROUP.DUPLICATED_BY]: z.array(taskLinkSchema),
})

export const createTaskLinkRequestSchema = z.object({
  type: taskLinkTypeSchema,
  taskKey: taskKeySchema,
})

export const taskLinkParamsSchema = taskParamsSchema.extend({ linkId: z.uuid() })

export const taskLinksResponseSchema = z.object({ links: taskLinksSchema })

export const taskDetailResponseSchema = z.object({
  task: taskWithWatchSchema,
  links: taskLinksSchema,
})
