import { MANAGEABLE_ROLES } from '@/workspaces/constants'
import type { WorkspaceRole } from '@/workspaces/types'

export function canRemoveMember(
  actor: WorkspaceRole,
  target: WorkspaceRole,
): boolean {
  return MANAGEABLE_ROLES[actor].includes(target)
}
