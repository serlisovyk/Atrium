import { z } from 'zod'
import { userSchema } from '@/users/schemas'
import { analyticsPeriodSchema, countSchema } from './project-analytics.schemas'

export const workloadCountsSchema = z.object({
  openTasks: countSchema,
  openEstimateMinutes: countSchema,
  overdueTasks: countSchema,
  closedTasks: countSchema,
})

export const workloadPersonSchema = workloadCountsSchema.extend({
  userId: z.uuid(),
  name: z.string().nullable(),
  avatarUrl: userSchema.shape.avatarUrl,
  loggedMinutes: countSchema,
})

export const projectWorkloadSchema = z.object({
  period: analyticsPeriodSchema,
  people: z.array(workloadPersonSchema),
  unassigned: workloadCountsSchema,
})

export const projectWorkloadResponseSchema = z.object({
  workload: projectWorkloadSchema,
})
