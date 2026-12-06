import type { LucideIcon } from 'lucide-react'
import type { AUDIT_EVENT_CATEGORY } from '../constants'

export type AuditEventCategory =
  (typeof AUDIT_EVENT_CATEGORY)[keyof typeof AUDIT_EVENT_CATEGORY]

export interface AuditEventIcon {
  icon: LucideIcon
  category: AuditEventCategory
}

export interface AuditEventIconProps {
  type: string
}
