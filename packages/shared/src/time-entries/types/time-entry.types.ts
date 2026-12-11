import type { z } from 'zod'
import type {
  createTimeEntryRequestSchema,
  timeEntriesResponseSchema,
  timeEntryResponseSchema,
  timeEntrySchema,
  updateTimeEntryRequestSchema,
} from '@/time-entries/schemas'

export type TimeEntry = z.infer<typeof timeEntrySchema>

export type CreateTimeEntryRequest = z.infer<typeof createTimeEntryRequestSchema>

export type UpdateTimeEntryRequest = z.infer<typeof updateTimeEntryRequestSchema>

export type TimeEntryResponse = z.infer<typeof timeEntryResponseSchema>

export type TimeEntriesResponse = z.infer<typeof timeEntriesResponseSchema>
