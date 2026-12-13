import type { z } from 'zod'
import type {
  auditDetailsSchema,
  auditEventSchema,
  auditEventsQuerySchema,
  auditEventsResponseSchema,
  auditEventTypeSchema,
} from '@/audit/schemas'

export type AuditDetails = z.infer<typeof auditDetailsSchema>

export type AuditEventType = z.infer<typeof auditEventTypeSchema>

export type AuditEvent = z.infer<typeof auditEventSchema>

export type AuditEventsQuery = z.infer<typeof auditEventsQuerySchema>

export type AuditEventsResponse = z.infer<typeof auditEventsResponseSchema>

export interface AuditDateRange {
  from?: string
  to?: string
}
