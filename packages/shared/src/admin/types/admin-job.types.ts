import type { z } from 'zod'
import type {
  adminJobErrorSchema,
  adminJobRunResponseSchema,
  adminJobRunSchema,
  adminJobSchema,
  adminJobsResponseSchema,
  jobResultSchema,
} from '@/admin/schemas'

export type JobResult = z.infer<typeof jobResultSchema>

export type AdminJobRun = z.infer<typeof adminJobRunSchema>

export type AdminJobError = z.infer<typeof adminJobErrorSchema>

export type AdminJob = z.infer<typeof adminJobSchema>

export type AdminJobsResponse = z.infer<typeof adminJobsResponseSchema>

export type AdminJobRunResponse = z.infer<typeof adminJobRunResponseSchema>
