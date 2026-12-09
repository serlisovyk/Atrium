import { WORKSPACE_ROLE } from '@atrium/shared'
import type { ProjectVisibility } from '../types'

export function toVisibleProjectsWhere(
  { workspace, role }: ProjectVisibility,
  userId: string,
) {
  if (role !== WORKSPACE_ROLE.GUEST) return { workspaceId: workspace.id }

  return {
    workspaceId: workspace.id,
    guests: { some: { membership: { userId } } },
  }
}
