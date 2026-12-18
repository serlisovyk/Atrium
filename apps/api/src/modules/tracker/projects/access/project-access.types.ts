import type { WorkspaceRole } from '@atrium/shared'

export interface ProjectArchivedRow {
  archivedAt: Date | null
}

export interface VisibilityWorkspace {
  id: string
}

export interface ProjectVisibility {
  workspace: VisibilityWorkspace
  role: WorkspaceRole
}
