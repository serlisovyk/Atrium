import { z } from 'zod'
import { timeEntrySchema } from '@/time-entries/schemas'

export const timerSchema = z.object({
  id: z.uuid(),
  startedAt: z.iso.datetime(),
  date: z.iso.date(),
  task: z.object({
    id: z.uuid(),
    number: z.number().int(),
    title: z.string(),
    projectId: z.uuid(),
    projectKey: z.string(),
    workspaceSlug: z.string(),
  }),
})

export const startTimerRequestSchema = z.object({ date: z.iso.date() })

export const timerResponseSchema = z.object({ timer: timerSchema.nullable() })

export const startTimerResponseSchema = z.object({
  timer: timerSchema,
  entry: timeEntrySchema.nullable(),
})

export const stopTimerResponseSchema = z.object({
  entry: timeEntrySchema.nullable(),
})
