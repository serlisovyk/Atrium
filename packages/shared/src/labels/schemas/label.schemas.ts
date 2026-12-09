import { z } from 'zod'
import { projectParamsSchema } from '@/projects/schemas'
import { DEFAULT_STATUS_COLOR } from '@/statuses/constants'
import { statusColorSchema } from '@/statuses/schemas'
import { LABEL_NAME_MAX_LENGTH, LABEL_NAME_MIN_LENGTH } from '../constants'

const labelNameSchema = z
  .string()
  .trim()
  .min(LABEL_NAME_MIN_LENGTH)
  .max(LABEL_NAME_MAX_LENGTH)

export const labelSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  color: statusColorSchema,
})

export const labelParamsSchema = projectParamsSchema.extend({ id: z.uuid() })

export const createLabelRequestSchema = z.object({
  name: labelNameSchema,
  color: statusColorSchema.default(DEFAULT_STATUS_COLOR),
})

export const updateLabelRequestSchema = z
  .object({
    name: labelNameSchema.optional(),
    color: statusColorSchema.optional(),
  })
  .refine(({ name, color }) => name !== undefined || color !== undefined)

export const labelResponseSchema = z.object({ label: labelSchema })

export const labelsResponseSchema = z.object({ labels: z.array(labelSchema) })
