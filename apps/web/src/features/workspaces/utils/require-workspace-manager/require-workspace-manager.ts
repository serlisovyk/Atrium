import { notFound } from '@tanstack/react-router'
import type { Workspace } from '@atrium/shared'
import { MANAGER_ROLES } from '../../constants'

export function requireWorkspaceManager(workspace: Workspace | undefined) {
  if (workspace && MANAGER_ROLES.includes(workspace.role)) return

  throw notFound()
}
