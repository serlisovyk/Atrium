import { AUDIT_EVENT_TYPE, type AuditEvent } from '@atrium/shared'

export function findIconEventKey({
  type,
  details,
}: Pick<AuditEvent, 'type' | 'details'>) {
  const icon = details?.icon

  if (icon !== 'set' && icon !== 'removed') return

  if (type === AUDIT_EVENT_TYPE.WORKSPACE_RENAMED) {
    return `audit.icon.workspace.${icon}` as const
  }

  if (type === AUDIT_EVENT_TYPE.PROJECT_RENAMED) {
    return `audit.icon.project.${icon}` as const
  }
}
