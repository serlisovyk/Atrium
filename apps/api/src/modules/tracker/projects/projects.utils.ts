import type { Project, ProjectListItem, ProjectWithSaved } from '@atrium/shared'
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

export function toProjectWithSaved(
  row: ProjectRow,
  isSaved: boolean,
): ProjectWithSaved {
  return { ...toProject(row), isSaved }
}

export function toProjectListItem(
  { _count, ...row }: ProjectListRow,
  isSaved: boolean,
): ProjectListItem {
  return { ...toProjectWithSaved(row, isSaved), taskCount: _count.tasks }
}
