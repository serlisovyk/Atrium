import type { AuthRequest } from '@modules/identity/auth'
import type { WorkspaceContext } from '@modules/workspaces/access'

export interface WorkspaceRequest extends AuthRequest {
  params: Record<string, unknown>
  workspace?: WorkspaceContext
}
