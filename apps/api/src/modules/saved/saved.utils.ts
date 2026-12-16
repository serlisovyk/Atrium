import {
  SAVED_KIND,
  TASK_KEY_SEPARATOR,
  type SavedItem,
  type SavedKind,
} from '@atrium/shared'
import { ACTIVE_TASK } from '@modules/tracker/tasks/active'
import type { Prisma } from '@common/prisma'
import type { SavedRow } from './saved.types'

export function toSavedWhere(
  userId: string,
  kind: SavedKind | undefined,
): Prisma.SavedItemWhereInput {
  if (kind === SAVED_KIND.TASK) return { userId, task: ACTIVE_TASK }

  if (kind === SAVED_KIND.PROJECT) return { userId, projectId: { not: null } }

  return {
    userId,
    OR: [{ projectId: { not: null } }, { task: ACTIVE_TASK }],
  }
}

export function toSavedItem(row: SavedRow): SavedItem | null {
  const { id, createdAt, task, project } = row

  const base = { id, createdAt: createdAt.toISOString() }

  if (task) {
    const { workspace, ...taskProject } = task.project

    return {
      ...base,
      kind: SAVED_KIND.TASK,
      task: {
        id: task.id,
        number: task.number,
        key: `${taskProject.key}${TASK_KEY_SEPARATOR}${task.number}`,
        title: task.title,
        project: taskProject,
      },
      workspace,
    }
  }

  if (!project) return null

  const { workspace, ...savedProject } = project

  return { ...base, kind: SAVED_KIND.PROJECT, project: savedProject, workspace }
}
