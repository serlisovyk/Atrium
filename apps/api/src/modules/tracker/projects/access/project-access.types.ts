import type { WorkspaceRole } from '@atrium/shared'

export interface ProjectArchivedRow {
  archivedAt: Date | null
}

export interface ProjectVisibility {
  workspace: { id: string }
  role: WorkspaceRole
}
