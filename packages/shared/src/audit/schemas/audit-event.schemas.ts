import { z } from 'zod'
import {
  AUDIT_EVENT_TYPE,
  AUDIT_EVENTS_PAGE_MAX,
  AUDIT_EVENTS_PAGE_SIZE_DEFAULT,
  AUDIT_EVENTS_PAGE_SIZE_MAX,
} from '@/audit/constants'

export const auditEventTypeSchema = z.enum(AUDIT_EVENT_TYPE)

export const auditAccountSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  name: z.string(),
})

export const auditDetailsSchema = z.record(z.string(), z.string())

export const auditEventSchema = z.object({
  id: z.uuid(),
  type: auditEventTypeSchema,
  actor: auditAccountSchema.nullable(),
  target: auditAccountSchema.nullable(),
  reason: z.string().nullable(),
  details: auditDetailsSchema.nullable(),
  createdAt: z.iso.datetime(),
})

export const auditEventsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(AUDIT_EVENTS_PAGE_MAX).default(1),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(AUDIT_EVENTS_PAGE_SIZE_MAX)
    .default(AUDIT_EVENTS_PAGE_SIZE_DEFAULT),
})

export const auditEventsResponseSchema = z.object({
  events: z.array(auditEventSchema),
  total: z.number().int().min(0),
  page: z.number().int(),
  pageSize: z.number().int(),
})
