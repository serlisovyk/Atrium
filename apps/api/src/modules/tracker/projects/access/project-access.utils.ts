import { WORKSPACE_ROLE } from '@atrium/shared'
import type { ProjectVisibility } from './project-access.types'

export function toVisibleProjectsWhere(
  visibility: ProjectVisibility,
  userId: string,
) {
  const { workspace, role } = visibility

  if (role !== WORKSPACE_ROLE.GUEST) return { workspaceId: workspace.id }

  return {
    workspaceId: workspace.id,
    guests: { some: { membership: { userId } } },
  }
}

export function toProjectsOfUserWhere(userId: string) {
  return {
    OR: [
      {
        workspace: {
          memberships: { some: { userId, role: { not: WORKSPACE_ROLE.GUEST } } },
        },
      },
      { guests: { some: { membership: { userId } } } },
    ],
  }
}
