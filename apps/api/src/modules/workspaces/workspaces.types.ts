import type { Workspace } from '@atrium/shared'

export interface WorkspaceRow extends Pick<Workspace, 'id' | 'name' | 'slug'> {
  createdAt: Date
}
