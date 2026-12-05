import { MANAGEABLE_ROLES } from '@/workspaces/constants'
import type { WorkspaceRole } from '@/workspaces/types'
import { canRemoveMember } from '../can-remove-member'

export function canChangeMemberRole(
  actor: WorkspaceRole,
  target: WorkspaceRole,
  role: WorkspaceRole,
): boolean {
  return canRemoveMember(actor, target) && MANAGEABLE_ROLES[actor].includes(role)
}
