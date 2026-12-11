import type { Project } from '@atrium/shared'
import type { ProjectRow } from './projects.types'

export function toProject(row: ProjectRow): Project {
  const { archivedAt, createdAt, updatedAt, ...project } = row

  return {
    ...project,
    archivedAt: archivedAt?.toISOString() ?? null,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  }
}
