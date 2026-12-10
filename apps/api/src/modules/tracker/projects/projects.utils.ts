import type { Project } from '@atrium/shared'
import type { ProjectRow } from './projects.types'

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
