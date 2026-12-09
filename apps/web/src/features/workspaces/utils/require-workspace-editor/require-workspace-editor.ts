import { notFound } from '@tanstack/react-router'
import type { Workspace } from '@atrium/shared'
import { EDITOR_ROLES } from '../../constants'

export function requireWorkspaceEditor(workspace: Workspace | undefined) {
  if (workspace && EDITOR_ROLES.includes(workspace.role)) return

  throw notFound()
}
