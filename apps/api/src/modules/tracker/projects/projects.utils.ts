import type { Project, ProjectListItem, ProjectWithSaved } from '@atrium/shared'
import type { ProjectListViewRow, ProjectViewRow } from './projects.types'

export function toProject(row: ProjectViewRow): Project {
  const { archivedAt, createdAt, updatedAt, ...project } = row

  return {
    ...project,
    archivedAt: archivedAt?.toISOString() ?? null,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  }
}

export function toProjectWithSaved(
  row: ProjectViewRow,
  isSaved: boolean,
): ProjectWithSaved {
  return { ...toProject(row), isSaved }
}

export function toProjectListItem(
  { _count, ...row }: ProjectListViewRow,
  isSaved: boolean,
): ProjectListItem {
  return { ...toProjectWithSaved(row, isSaved), taskCount: _count.tasks }
}
