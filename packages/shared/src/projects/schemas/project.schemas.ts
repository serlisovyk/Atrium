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
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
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
  })
  .refine(({ name, description }) => name !== undefined || description !== undefined)

export const deleteProjectRequestSchema = z.object({ key: projectKeySchema })

export const projectResponseSchema = z.object({ project: projectSchema })

export const projectsResponseSchema = z.object({
  projects: z.array(projectSchema),
})
