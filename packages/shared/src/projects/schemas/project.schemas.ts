import { z } from 'zod'
import { slugSchema } from '@/slugs/schemas'
import {
  PROJECT_DESCRIPTION_MAX_LENGTH,
  PROJECT_KEY_MAX_LENGTH,
  PROJECT_KEY_MIN_LENGTH,
  PROJECT_KEY_PATTERN,
  PROJECT_NAME_MAX_LENGTH,
  PROJECT_NAME_MIN_LENGTH,
} from '../constants'

export const projectKeySchema = z
  .string()
  .min(PROJECT_KEY_MIN_LENGTH)
  .max(PROJECT_KEY_MAX_LENGTH)
  .regex(PROJECT_KEY_PATTERN)

export const projectNameSchema = z
  .string()
  .trim()
  .min(PROJECT_NAME_MIN_LENGTH)
  .max(PROJECT_NAME_MAX_LENGTH)

export const projectDescriptionSchema = z
  .string()
  .trim()
  .max(PROJECT_DESCRIPTION_MAX_LENGTH)

export const projectSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  key: projectKeySchema,
  description: z.string(),
  archivedAt: z.iso.datetime().nullable(),
  sprintsEnabled: z.boolean(),
  iconUrl: z.url().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

export const projectWithSavedSchema = projectSchema.extend({
  isSaved: z.boolean(),
})

export const projectListItemSchema = projectWithSavedSchema.extend({
  taskCount: z.number().int().nonnegative(),
})

export const projectParamsSchema = z.object({
  slug: slugSchema,
  key: projectKeySchema,
})

export const createProjectRequestSchema = z.object({
  name: projectNameSchema,
  key: projectKeySchema,
  description: projectDescriptionSchema.default(''),
  copyStatusesFrom: projectKeySchema.optional(),
})

export const updateProjectRequestSchema = z
  .object({
    name: projectNameSchema.optional(),
    description: projectDescriptionSchema.optional(),
    sprintsEnabled: z.boolean().optional(),
  })
  .refine((body) => Object.keys(body).length > 0)

export const deleteProjectRequestSchema = z.object({ key: projectKeySchema })

export const projectResponseSchema = z.object({ project: projectWithSavedSchema })

export const projectsResponseSchema = z.object({
  projects: z.array(projectListItemSchema),
})
