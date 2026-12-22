import { z } from 'zod'
import { projectSchema } from '@/projects/schemas'
import { statusSchema } from '@/statuses/schemas'
import { taskFeedUserSchema, taskSchema } from '@/tasks/schemas'
import {
  SEARCH_LIMIT_DEFAULT,
  SEARCH_LIMIT_MAX,
  SEARCH_QUERY_MAX_LENGTH,
  SEARCH_QUERY_MIN_LENGTH,
} from '../constants'

export const searchQuerySchema = z.object({
  searchTerm: z
    .string()
    .trim()
    .min(SEARCH_QUERY_MIN_LENGTH)
    .max(SEARCH_QUERY_MAX_LENGTH),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(SEARCH_LIMIT_MAX)
    .default(SEARCH_LIMIT_DEFAULT),
})

export const searchFragmentPieceSchema = z.object({
  text: z.string(),
  isMatch: z.boolean(),
})

export const searchTaskSchema = taskSchema
  .pick({ id: true, number: true, key: true, title: true })
  .extend({
    status: statusSchema,
    project: projectSchema.pick({ key: true, name: true }),
    isArchived: z.boolean(),
    fragment: z.array(searchFragmentPieceSchema),
  })

export const searchProjectSchema = projectSchema
  .pick({ id: true, key: true, name: true, iconUrl: true })
  .extend({ isArchived: z.boolean() })

export const searchCommentSchema = z.object({
  id: z.uuid(),
  author: taskFeedUserSchema.nullable(),
  createdAt: z.iso.datetime(),
  task: taskSchema.pick({ number: true, key: true, title: true }),
  project: projectSchema.pick({ key: true, name: true }),
  isArchived: z.boolean(),
  fragment: z.array(searchFragmentPieceSchema),
})

export const searchResponseSchema = z.object({
  tasks: z.array(searchTaskSchema),
  projects: z.array(searchProjectSchema),
  comments: z.array(searchCommentSchema),
})
