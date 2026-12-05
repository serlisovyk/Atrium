import type { AuthRequest } from '@modules/auth'
import type { Workspace } from '@atrium/shared'

export interface WorkspaceRow extends Pick<Workspace, 'id' | 'name' | 'slug'> {
  createdAt: Date
}

export interface WorkspaceContext {
  workspace: WorkspaceRow
  role: Workspace['role']
}

export interface WorkspaceRequest extends AuthRequest {
  params: Record<string, unknown>
  workspace?: WorkspaceContext
}
