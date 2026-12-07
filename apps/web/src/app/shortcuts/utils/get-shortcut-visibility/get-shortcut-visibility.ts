import type { Workspace } from '@atrium/shared'
import { MANAGER_ROLES } from '@features/workspaces'
import type { Shortcut, ShortcutVisibility } from '../../types'

export function getShortcutVisibility(
  { action }: Shortcut,
  workspace: Workspace | undefined,
): ShortcutVisibility {
  if (action.kind === 'openShortcuts') return 'available'

  const isManagerOnly = action.kind === 'navigate' && action.isManagerOnly

  if (!workspace) return isManagerOnly ? 'hidden' : 'muted'

  if (isManagerOnly && !MANAGER_ROLES.includes(workspace.role)) return 'hidden'

  return 'available'
}
