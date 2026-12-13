import { z } from 'zod'
import {
  burndownSchema,
  timeZoneSchema,
  velocitySprintSchema,
} from '@/sprints/schemas'
import { SPRINT_VELOCITY_MAX, TIME_ZONE_DEFAULT } from '@/sprints/constants'
import { statusCategorySchema } from '@/statuses/schemas'
import { taskPrioritySchema } from '@/tasks/schemas'
import {
  ANALYTICS_WEEKS_DEFAULT,
  ANALYTICS_WEEKS_MAX,
  ANALYTICS_WEEKS_MIN,
} from '../constants'

export const countSchema = z.number().int().min(0)

export const projectAnalyticsQuerySchema = z.object({
  weeks: z.coerce
    .number()
    .int()
    .min(ANALYTICS_WEEKS_MIN)
    .max(ANALYTICS_WEEKS_MAX)
    .default(ANALYTICS_WEEKS_DEFAULT),
  tz: timeZoneSchema.default(TIME_ZONE_DEFAULT),
})

export const analyticsPeriodSchema = z.object({
  from: z.iso.date(),
  to: z.iso.date(),
  weeks: z.number().int().min(ANALYTICS_WEEKS_MIN).max(ANALYTICS_WEEKS_MAX),
  timeZone: z.string(),
})

export const analyticsCategoryCountSchema = z.object({
  category: statusCategorySchema,
  count: countSchema,
})

export const analyticsPriorityCountSchema = z.object({
  priority: taskPrioritySchema,
  count: countSchema,
})

export const analyticsTasksSchema = z.object({
  total: countSchema,
  byCategory: z.array(analyticsCategoryCountSchema),
  byPriority: z.array(analyticsPriorityCountSchema),
  overdue: countSchema,
})

export const analyticsWeekSchema = z.object({
  weekStart: z.iso.date(),
  completed: countSchema,
})

export const analyticsCycleTimeSchema = z.object({
  tasks: countSchema,
  averageMinutes: countSchema.nullable(),
  medianMinutes: countSchema.nullable(),
})

export const analyticsActiveSprintSchema = z.object({
  id: z.uuid(),
  number: z.number().int().min(1),
  name: z.string(),
  burndown: burndownSchema,
})

export const analyticsSprintsSchema = z.object({
  velocity: z.array(velocitySprintSchema).max(SPRINT_VELOCITY_MAX),
  active: analyticsActiveSprintSchema.nullable(),
})

export const projectAnalyticsSchema = z.object({
  period: analyticsPeriodSchema,
  tasks: analyticsTasksSchema,
  throughput: z.array(analyticsWeekSchema).max(ANALYTICS_WEEKS_MAX),
  cycleTime: analyticsCycleTimeSchema,
  spentMinutes: countSchema,
  sprints: analyticsSprintsSchema.nullable(),
})

export const projectAnalyticsResponseSchema = z.object({
  analytics: projectAnalyticsSchema,
})
