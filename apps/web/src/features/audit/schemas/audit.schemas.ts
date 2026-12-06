import { z } from 'zod'
import { AUDIT_EVENTS_PAGE_MAX } from '@atrium/shared'

export const auditSearchSchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(AUDIT_EVENTS_PAGE_MAX)
    .optional()
    .catch(undefined),
})
