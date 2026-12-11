import type { z } from 'zod'
import type {
  completeSprintRequestSchema,
  createSprintRequestSchema,
  sprintResponseSchema,
  sprintSchema,
  sprintsResponseSchema,
  updateSprintRequestSchema,
} from '@/sprints/schemas'
import type { SPRINT_STATE } from '../constants'

export type Sprint = z.infer<typeof sprintSchema>

export type SprintState = (typeof SPRINT_STATE)[keyof typeof SPRINT_STATE]

export type CompleteSprintRequest = z.infer<typeof completeSprintRequestSchema>

export type CreateSprintRequest = z.infer<typeof createSprintRequestSchema>

export type UpdateSprintRequest = z.infer<typeof updateSprintRequestSchema>

export type SprintResponse = z.infer<typeof sprintResponseSchema>

export type SprintsResponse = z.infer<typeof sprintsResponseSchema>

export interface SprintDates {
  startDate?: string | null
  endDate?: string | null
}
