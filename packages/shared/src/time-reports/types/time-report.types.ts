import type { z } from 'zod'
import type {
  sprintTimeReportQuerySchema,
  timeReportPersonSchema,
  timeReportPeriodSchema,
  timeReportQuerySchema,
  timeReportResponseSchema,
  timeReportSchema,
  timeReportSprintSchema,
  timeReportTaskSchema,
} from '@/time-reports/schemas'

export interface TimeReportDays {
  from: string
  to: string
}

export type SprintTimeReportQuery = z.infer<typeof sprintTimeReportQuerySchema>

export type TimeReportQuery = z.infer<typeof timeReportQuerySchema>

export type TimeReportPeriod = z.infer<typeof timeReportPeriodSchema>

export type TimeReportSprint = z.infer<typeof timeReportSprintSchema>

export type TimeReportTask = z.infer<typeof timeReportTaskSchema>

export type TimeReportPerson = z.infer<typeof timeReportPersonSchema>

export type TimeReport = z.infer<typeof timeReportSchema>

export type TimeReportResponse = z.infer<typeof timeReportResponseSchema>
