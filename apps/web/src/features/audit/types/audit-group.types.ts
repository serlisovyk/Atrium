import type { AUDIT_GROUP } from '../constants'

export type AuditGroup = (typeof AUDIT_GROUP)[keyof typeof AUDIT_GROUP]
