import { WORKSPACE_ROLE, type WorkspaceRole } from '@atrium/shared'

export function canPurgeTrash(role: WorkspaceRole): boolean {
  return role === WORKSPACE_ROLE.OWNER || role === WORKSPACE_ROLE.ADMIN
}
