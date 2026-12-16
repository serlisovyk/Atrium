import type { WorkspaceRole } from '@atrium/shared'
import { EDITOR_ROLES, MANAGER_ROLES } from '@features/workspaces'
import type { CommandDefinition } from '../../types'

const ROLES_BY_ACCESS = {
  editor: EDITOR_ROLES,
  manager: MANAGER_ROLES,
} as const

export function isCommandAvailable(
  definition: Pick<CommandDefinition, 'access'>,
  role: WorkspaceRole,
) {
  const { access } = definition

  if (access === 'everyone') return true

  return ROLES_BY_ACCESS[access].includes(role)
}
