import type { Project, WorkspaceRole } from '@atrium/shared'
import { PROJECT_FULL_ACCESS_ROLES } from './projects.constants'
import type { ProjectRow } from './projects.types'

export function canSeeAllProjects(role: WorkspaceRole): boolean {
  const fullAccessRoles: readonly WorkspaceRole[] = PROJECT_FULL_ACCESS_ROLES

  return fullAccessRoles.includes(role)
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
