import { AUDIT_EVENT_TYPE, type AuditEventType } from '@atrium/shared'
import { AUDIT_EVENT_ICONS, DEFAULT_AUDIT_EVENT_ICON } from '../../constants'

const isKnownType = (type: string): type is AuditEventType => {
  return Object.values<string>(AUDIT_EVENT_TYPE).includes(type)
}

export function getAuditEventIcon(type: string) {
  if (!isKnownType(type)) {
    return DEFAULT_AUDIT_EVENT_ICON
  }

  return AUDIT_EVENT_ICONS[type]
}
