import { z } from 'zod'
import {
  AUDIT_DATES_ORDER_ISSUE,
  AUDIT_EVENT_TYPE,
  AUDIT_EVENTS_PAGE_MAX,
  AUDIT_EVENTS_PAGE_SIZE_DEFAULT,
  AUDIT_EVENTS_PAGE_SIZE_MAX,
  AUDIT_FILTER_VALUE_SEPARATOR,
  AUDIT_FILTER_VALUES_MAX,
  AUDIT_SEARCH_MAX_LENGTH,
} from '@/audit/constants'
import type { AuditDateRange } from '@/audit/types'

export const auditEventTypeSchema = z.enum(AUDIT_EVENT_TYPE)

const auditTypeListSchema = z
  .string()
  .transform((value) =>
    value
      .split(AUDIT_FILTER_VALUE_SEPARATOR)
      .map((part) => part.trim())
      .filter(Boolean),
  )
  .pipe(z.array(auditEventTypeSchema).min(1).max(AUDIT_FILTER_VALUES_MAX))

function areDatesInOrder(dates: AuditDateRange): boolean {
  const { from, to } = dates

  if (!from || !to) return true

  const isInOrder = from <= to

  return isInOrder
}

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

export const auditEventsQuerySchema = z
  .object({
    searchTerm: z.string().trim().min(1).max(AUDIT_SEARCH_MAX_LENGTH).optional(),
    type: auditTypeListSchema.optional(),
    actorId: z.uuid().optional(),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    page: z.coerce.number().int().min(1).max(AUDIT_EVENTS_PAGE_MAX).default(1),
    pageSize: z.coerce
      .number()
      .int()
      .min(1)
      .max(AUDIT_EVENTS_PAGE_SIZE_MAX)
      .default(AUDIT_EVENTS_PAGE_SIZE_DEFAULT),
  })
  .refine(areDatesInOrder, AUDIT_DATES_ORDER_ISSUE)

export const auditEventsResponseSchema = z.object({
  events: z.array(auditEventSchema),
  total: z.number().int().min(0),
  page: z.number().int(),
  pageSize: z.number().int(),
})
