import type { WorkspaceRole } from '@atrium/shared'

export interface ProjectVisibility {
  workspace: { id: string }
  role: WorkspaceRole
}
