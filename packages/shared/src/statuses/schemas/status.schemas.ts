import { z } from 'zod'
import { projectParamsSchema } from '@/projects/schemas'
import {
  DEFAULT_STATUS_COLOR,
  STATUS_CATEGORY,
  STATUS_COLOR,
  STATUS_NAME_MAX_LENGTH,
  STATUS_NAME_MIN_LENGTH,
} from '../constants'

export const statusCategorySchema = z.enum(STATUS_CATEGORY)

export const statusColorSchema = z.enum(STATUS_COLOR)

export const statusNameSchema = z
  .string()
  .trim()
  .min(STATUS_NAME_MIN_LENGTH)
  .max(STATUS_NAME_MAX_LENGTH)

export const statusSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  color: statusColorSchema,
  category: statusCategorySchema,
})

export const statusParamsSchema = projectParamsSchema.extend({ id: z.uuid() })

export const createStatusRequestSchema = z.object({
  name: statusNameSchema,
  color: statusColorSchema.default(DEFAULT_STATUS_COLOR),
  category: statusCategorySchema,
})

export const updateStatusRequestSchema = z
  .object({
    name: statusNameSchema.optional(),
    color: statusColorSchema.optional(),
    category: statusCategorySchema.optional(),
  })
  .refine(
    ({ name, color, category }) =>
      name !== undefined || color !== undefined || category !== undefined,
  )

export const statusPositionRequestSchema = z.object({
  afterId: z.uuid().nullable(),
})

export const deleteStatusQuerySchema = z.object({ moveTo: z.uuid().optional() })

export const statusResponseSchema = z.object({ status: statusSchema })

export const statusesResponseSchema = z.object({
  statuses: z.array(statusSchema),
})
