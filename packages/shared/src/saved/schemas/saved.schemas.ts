import { z } from 'zod'
import { pageMetaSchema, pageQuerySchema } from '@/pagination/schemas'
import { SAVED_KIND } from '../constants'

export const savedKindSchema = z.enum(SAVED_KIND)

export const savedQuerySchema = pageQuerySchema.extend({
  kind: savedKindSchema.optional(),
})

export const savedTaskParamsSchema = z.object({ taskId: z.uuid() })

export const savedProjectParamsSchema = z.object({ projectId: z.uuid() })

const savedProjectSchema = z.object({
  id: z.uuid(),
  key: z.string(),
  name: z.string(),
})

const savedWorkspaceSchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  name: z.string(),
})

const savedItemBaseSchema = z.object({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  workspace: savedWorkspaceSchema,
})

export const savedTaskItemSchema = savedItemBaseSchema.extend({
  kind: z.literal(SAVED_KIND.TASK),
  task: z.object({
    id: z.uuid(),
    number: z.number().int().min(1),
    key: z.string(),
    title: z.string(),
    project: savedProjectSchema,
  }),
})

export const savedProjectItemSchema = savedItemBaseSchema.extend({
  kind: z.literal(SAVED_KIND.PROJECT),
  project: savedProjectSchema,
})

export const savedItemSchema = z.discriminatedUnion('kind', [
  savedTaskItemSchema,
  savedProjectItemSchema,
])

export const savedResponseSchema = pageMetaSchema.extend({
  items: z.array(savedItemSchema),
})
