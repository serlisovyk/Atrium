import type { z } from 'zod'
import type {
  createLabelRequestSchema,
  labelResponseSchema,
  labelSchema,
  labelsResponseSchema,
  updateLabelRequestSchema,
} from '@/labels/schemas'

export type Label = z.infer<typeof labelSchema>

export type CreateLabelRequest = z.infer<typeof createLabelRequestSchema>

export type UpdateLabelRequest = z.infer<typeof updateLabelRequestSchema>

export type LabelResponse = z.infer<typeof labelResponseSchema>

export type LabelsResponse = z.infer<typeof labelsResponseSchema>
