import { z } from 'zod'
import { userSchema } from '@/users/schemas'
import { timeZoneSchema } from '@/sprints/schemas'
import { TIME_ZONE_DEFAULT } from '@/sprints/constants'
import { TIME_REPORT_PERIOD_ISSUE } from '../constants'
import { isTimeReportPeriod } from '../utils'

const minutesSchema = z.number().int().min(0)

const timeReportDaySchema = z.iso.date()

export const sprintTimeReportQuerySchema = z.object({
  tz: timeZoneSchema.default(TIME_ZONE_DEFAULT),
})

export const timeReportQuerySchema = z
  .object({
    from: timeReportDaySchema,
    to: timeReportDaySchema,
  })
  .refine(isTimeReportPeriod, TIME_REPORT_PERIOD_ISSUE)

export const timeReportPeriodSchema = z.object({
  from: timeReportDaySchema,
  to: timeReportDaySchema,
  timeZone: z.string().nullable(),
})

export const timeReportSprintSchema = z.object({
  id: z.uuid(),
  number: z.number().int().min(1),
  name: z.string(),
})

export const timeReportTaskSchema = z.object({
  key: z.string(),
  number: z.number().int().min(1),
  title: z.string(),
  estimateMinutes: minutesSchema.nullable(),
  spentMinutes: minutesSchema,
  differenceMinutes: z.number().int().nullable(),
})

export const timeReportPersonSchema = z.object({
  userId: z.uuid(),
  name: z.string().nullable(),
  avatarUrl: userSchema.shape.avatarUrl,
  spentMinutes: minutesSchema,
  taskCount: z.number().int().min(0),
})

export const timeReportSchema = z.object({
  period: timeReportPeriodSchema,
  sprint: timeReportSprintSchema.nullable(),
  spentMinutes: minutesSchema,
  estimateMinutes: minutesSchema,
  tasks: z.array(timeReportTaskSchema),
  people: z.array(timeReportPersonSchema),
})

export const timeReportResponseSchema = z.object({ report: timeReportSchema })
