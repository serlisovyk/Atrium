import type { z } from 'zod'
import type {
  burndownDaySchema,
  burndownQuerySchema,
  burndownResponseSchema,
  burndownSchema,
  velocityResponseSchema,
  velocitySprintSchema,
} from '@/sprints/schemas'

export type VelocitySprint = z.infer<typeof velocitySprintSchema>

export type VelocityResponse = z.infer<typeof velocityResponseSchema>

export type BurndownQuery = z.infer<typeof burndownQuerySchema>

export type BurndownDay = z.infer<typeof burndownDaySchema>

export type Burndown = z.infer<typeof burndownSchema>

export type BurndownResponse = z.infer<typeof burndownResponseSchema>
