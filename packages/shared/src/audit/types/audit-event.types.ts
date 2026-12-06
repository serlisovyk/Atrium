import type { z } from 'zod'
import type {
  auditEventSchema,
  auditEventsQuerySchema,
  auditEventsResponseSchema,
  auditEventTypeSchema,
} from '@/audit/schemas'

export type AuditEventType = z.infer<typeof auditEventTypeSchema>

export type AuditEvent = z.infer<typeof auditEventSchema>

export type AuditEventsQuery = z.infer<typeof auditEventsQuerySchema>

export type AuditEventsResponse = z.infer<typeof auditEventsResponseSchema>
