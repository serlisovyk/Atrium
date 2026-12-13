import type { z } from 'zod'
import type { auditSearchSchema, workspaceAuditSearchSchema } from '../schemas'

export type AuditSearch = z.infer<typeof auditSearchSchema>

export type WorkspaceAuditSearch = z.infer<typeof workspaceAuditSearchSchema>

export interface AuditSearchDays {
  from?: string
  to?: string
}
