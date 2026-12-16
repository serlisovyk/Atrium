import { WORKSPACE_ROLE, type Project, type Workspace } from '@atrium/shared'
import { MANAGER_ROLES } from '@features/workspaces'
import type { Shortcut, ShortcutVisibility } from '../../types'

function getNewTaskVisibility(
  workspace: Workspace | undefined,
  project: Project | undefined,
): ShortcutVisibility {
  const isGuest = workspace?.role === WORKSPACE_ROLE.GUEST
  const isActiveProject = project?.archivedAt === null

  if (isGuest) return 'hidden'

  if (!workspace || !isActiveProject) return 'muted'

  return 'available'
}

export function getShortcutVisibility(
  { action }: Shortcut,
  workspace: Workspace | undefined,
  project: Project | undefined,
): ShortcutVisibility {
  if (action.kind === 'newTask') return getNewTaskVisibility(workspace, project)

  if (action.kind === 'openSearch') return workspace ? 'available' : 'muted'

  if (action.kind !== 'navigate') return 'available'

  const { isManagerOnly } = action

  if (!workspace) return isManagerOnly ? 'hidden' : 'muted'

  if (isManagerOnly && !MANAGER_ROLES.includes(workspace.role)) return 'hidden'

  return 'available'
}
