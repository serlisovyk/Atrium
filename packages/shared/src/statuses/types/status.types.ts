import type { z } from 'zod'
import type {
  createStatusRequestSchema,
  statusCategorySchema,
  statusColorSchema,
  statusPositionRequestSchema,
  statusResponseSchema,
  statusesResponseSchema,
  updateStatusRequestSchema,
} from '@/statuses/schemas'

export type StatusCategory = z.infer<typeof statusCategorySchema>

export type StatusColor = z.infer<typeof statusColorSchema>

export type CreateStatusRequest = z.infer<typeof createStatusRequestSchema>

export type UpdateStatusRequest = z.infer<typeof updateStatusRequestSchema>

export type StatusPositionRequest = z.infer<typeof statusPositionRequestSchema>

export type StatusResponse = z.infer<typeof statusResponseSchema>

export type StatusesResponse = z.infer<typeof statusesResponseSchema>
