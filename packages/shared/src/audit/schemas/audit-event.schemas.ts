import { z } from 'zod'
import { userSchema } from '@/users/schemas'
import {
  AUDIT_DATES_ORDER_ISSUE,
  AUDIT_EVENT_TYPE,
  AUDIT_EVENTS_PAGE_SIZE_DEFAULT,
  AUDIT_FILTER_VALUE_SEPARATOR,
  AUDIT_FILTER_VALUES_MAX,
  AUDIT_SEARCH_MAX_LENGTH,
} from '@/audit/constants'
import { createPageQuerySchema, pageMetaSchema } from '@/pagination/schemas'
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
  avatarUrl: userSchema.shape.avatarUrl,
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

const auditEventsFieldsSchema = createPageQuerySchema(
  AUDIT_EVENTS_PAGE_SIZE_DEFAULT,
).extend({
  searchTerm: z.string().trim().min(1).max(AUDIT_SEARCH_MAX_LENGTH).optional(),
  type: auditTypeListSchema.optional(),
  actorId: z.uuid().optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
})

export const auditEventsQuerySchema = auditEventsFieldsSchema.refine(
  areDatesInOrder,
  AUDIT_DATES_ORDER_ISSUE,
)

export const auditEventsWithoutActorQuerySchema = auditEventsFieldsSchema
  .omit({ actorId: true })
  .refine(areDatesInOrder, AUDIT_DATES_ORDER_ISSUE)

export const auditEventsResponseSchema = pageMetaSchema.extend({
  events: z.array(auditEventSchema),
})
