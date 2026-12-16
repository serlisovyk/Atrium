import type { Project, ProjectListItem } from '@atrium/shared'
import type { ProjectListRow, ProjectRow } from './projects.types'

export function toProject(row: ProjectRow): Project {
  const { archivedAt, createdAt, updatedAt, ...project } = row

  return {
    ...project,
    archivedAt: archivedAt?.toISOString() ?? null,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  }
}

export function toProjectListItem({
  _count,
  ...row
}: ProjectListRow): ProjectListItem {
  return { ...toProject(row), taskCount: _count.tasks }
}
