import { WORKSPACE_ROLE, type Project } from '@atrium/shared'
import type { Prisma } from '@common/prisma'
import type { ProjectRow, ProjectVisibility } from './projects.types'

export function toVisibleProjectsWhere(
  { workspace, role }: ProjectVisibility,
  userId: string,
): Prisma.ProjectWhereInput {
  if (role !== WORKSPACE_ROLE.GUEST) return { workspaceId: workspace.id }

  return {
    workspaceId: workspace.id,
    guests: { some: { membership: { userId } } },
  }
}

export function toProject({
  archivedAt,
  createdAt,
  updatedAt,
  ...project
}: ProjectRow): Project {
  return {
    ...project,
    archivedAt: archivedAt?.toISOString() ?? null,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  }
}
