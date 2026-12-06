import type { Workspace } from '@atrium/shared'
import { MANAGER_ROLES } from '@features/workspaces'
import type { Shortcut } from '../../types'

export function isShortcutAvailable(
  { action }: Shortcut,
  workspace: Workspace | undefined,
) {
  if (action.kind === 'openShortcuts') return true

  if (!workspace) return false

  if (action.kind === 'navigate' && action.isManagerOnly) {
    return MANAGER_ROLES.includes(workspace.role)
  }

  return true
}
