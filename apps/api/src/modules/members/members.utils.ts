import type { WorkspaceRole } from '@atrium/shared'
import { MANAGEABLE_ROLES } from './members.constants'

export function canRemove(actor: WorkspaceRole, target: WorkspaceRole): boolean {
  return MANAGEABLE_ROLES[actor].includes(target)
}

export function canChangeRole(
  actor: WorkspaceRole,
  target: WorkspaceRole,
  role: WorkspaceRole,
): boolean {
  return canRemove(actor, target) && MANAGEABLE_ROLES[actor].includes(role)
}
