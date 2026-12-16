import { z } from 'zod'
import { ADMIN_JOB_NAME_MAX_LENGTH } from '@/admin/constants'

export const jobResultSchema = z.object({
  summary: z.string(),
  counts: z.record(z.string(), z.number()),
})

export const adminJobRunSchema = z.object({
  finishedAt: z.iso.datetime(),
  durationMs: z.number().int().min(0),
  result: jobResultSchema.nullable(),
})

export const adminJobErrorSchema = z.object({
  failedAt: z.iso.datetime(),
  message: z.string(),
})

export const adminJobSchema = z.object({
  queue: z.string(),
  name: z.string(),
  pattern: z.string().nullable(),
  nextRunAt: z.iso.datetime().nullable(),
  lastRun: adminJobRunSchema.nullable(),
  lastError: adminJobErrorSchema.nullable(),
})

export const adminJobsResponseSchema = z.object({ jobs: z.array(adminJobSchema) })

export const adminJobParamsSchema = z.object({
  name: z.string().min(1).max(ADMIN_JOB_NAME_MAX_LENGTH),
})

export const adminJobRunResponseSchema = z.object({
  queue: z.string(),
  name: z.string(),
})
