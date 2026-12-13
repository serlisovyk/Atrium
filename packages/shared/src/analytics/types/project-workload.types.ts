import type { z } from 'zod'
import type {
  projectWorkloadResponseSchema,
  workloadCountsSchema,
  workloadPersonSchema,
} from '@/analytics/schemas'

export type WorkloadCounts = z.infer<typeof workloadCountsSchema>

export type WorkloadPerson = z.infer<typeof workloadPersonSchema>

export type ProjectWorkloadResponse = z.infer<typeof projectWorkloadResponseSchema>
