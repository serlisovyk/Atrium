import { z } from 'zod'
import {
  SPRINT_BURNDOWN_DAYS_MAX,
  SPRINT_VELOCITY_MAX,
  TIME_ZONE_DEFAULT,
} from '../constants'
import { isTimeZone } from '../utils'

export const timeZoneSchema = z.string().refine(isTimeZone)

export const velocitySprintSchema = z.object({
  id: z.uuid(),
  number: z.number().int().min(1),
  name: z.string(),
  startPoints: z.number().int(),
  completedPoints: z.number().int(),
})

export const velocityResponseSchema = z.object({
  sprints: z.array(velocitySprintSchema).max(SPRINT_VELOCITY_MAX),
})

export const burndownQuerySchema = z.object({
  timeZone: timeZoneSchema.default(TIME_ZONE_DEFAULT),
})

export const burndownDaySchema = z.object({
  date: z.iso.date(),
  scope: z.number().nullable(),
  remaining: z.number().nullable(),
  ideal: z.number(),
})

export const burndownSchema = z.object({
  sprintId: z.uuid(),
  startPoints: z.number().int(),
  days: z.array(burndownDaySchema).max(SPRINT_BURNDOWN_DAYS_MAX),
})

export const burndownResponseSchema = z.object({ burndown: burndownSchema })
